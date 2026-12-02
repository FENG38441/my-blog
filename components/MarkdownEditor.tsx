"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import TurndownService from "turndown";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: number;
  imageUploader?: (file: File) => Promise<string>;
}

const turndown = new TurndownService({
  headingStyle: "atx",
  bulletListMarker: "-",
  codeBlockStyle: "fenced",
});

/** 极简 Markdown → HTML（仅处理工具栏常见语法） */
function mdToHtml(md: string): string {
  let html = md;

  html = html.replace(/```([a-z]*)\n([\s\S]*?)```/g, (_m, lang, code) => {
    return `<pre><code class="language-${lang}">${escapeHtml(code)}</code></pre>`;
  });
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />');
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

  // 表格
  html = html.replace(
    /\|(.+)\|\n\|[-:|\s]+\|\n([\s\S]+?)(?:\n\n|$)/g,
    (_m, header, body) => {
      const headCells = header.split("|").map((s: string) => s.trim()).filter(Boolean);
      const rows = body
        .trim()
        .split("\n")
        .map((row: string) => row.split("|").map((s: string) => s.trim()).filter(Boolean));
      let t = "<table class=\"editor-table\"><thead><tr>";
      headCells.forEach((c: string) => (t += `<th>${c}</th>`));
      t += "</tr></thead><tbody>";
      rows.forEach((row: string[]) => {
        t += "<tr>";
        row.forEach((c: string) => (t += `<td>${c}</td>`));
        t += "</tr>";
      });
      t += "</tbody></table>";
      return t;
    }
  );

  html = html.replace(/^---+$/gm, "<hr />");
  html = html.replace(/^(#{1,6})\s+(.+)$/gm, (_m, hashes, text) => {
    const lvl = hashes.length;
    return `<h${lvl}>${text}</h${lvl}>`;
  });
  html = html.replace(/^>\s+(.+)$/gm, "<blockquote>$1</blockquote>");

  html = html.replace(/^\d+\.\s+(.+)$/gm, "<li>$1</li>");
  html = html.replace(/^[-*]\s+(.+)$/gm, "<li>$1</li>");
  html = html.replace(/((?:<li>.*<\/li>\n?)+)/g, "<ul>$1</ul>");

  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
  html = html.replace(/_([^_\n]+)_/g, "<em>$1</em>");

  const paragraphs = html.split(/\n\n+/);
  html = paragraphs
    .map((p) => {
      p = p.trim();
      if (!p) return "";
      if (/^(?:<h\d|<ul|<ol|<li|<blockquote|<pre|<table|<hr|<img)/i.test(p)) return p;
      return `<p>${p.replace(/\n/g, "<br />")}</p>`;
    })
    .join("");

  return html;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** 清空选区后插入 HTML */
function insertHtmlAtSelection(html: string) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  range.deleteContents();
  const temp = document.createElement("div");
  temp.innerHTML = html;
  const frag = document.createDocumentFragment();
  let lastNode: Node | null = null;
  while (temp.firstChild) {
    lastNode = frag.appendChild(temp.firstChild);
  }
  range.insertNode(frag);
  if (lastNode) {
    range.setStartAfter(lastNode);
    range.setEndAfter(lastNode);
    sel.removeAllRanges();
    sel.addRange(range);
  }
}

/** 选区包裹标签 */
function wrapSelection(tag: "strong" | "em" | "code") {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed) return;
  const range = sel.getRangeAt(0);
  const node = document.createElement(tag);
  try {
    node.appendChild(range.extractContents());
    range.insertNode(node);
    sel.removeAllRanges();
    const r = document.createRange();
    r.selectNodeContents(node);
    sel.addRange(r);
  } catch {
    /* noop */
  }
}

/** 当前块级行变标签 */
function setLineTag(tag: "h2" | "h3" | "blockquote" | "ul" | "ol") {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  const blockParent = range.startContainer.parentElement?.closest(
    "p, h1, h2, h3, h4, h5, h6, li, blockquote"
  );
  if (!blockParent) return;

  if (tag === "ul" || tag === "ol") {
    const li = document.createElement("li");
    li.innerHTML = blockParent.innerHTML;
    const list = document.createElement(tag);
    list.appendChild(li);
    blockParent.replaceWith(list);
    return;
  }

  if (tag === "blockquote") {
    const bq = document.createElement("blockquote");
    bq.innerHTML = blockParent.innerHTML;
    blockParent.replaceWith(bq);
    return;
  }

  // H2/H3
  const heading = document.createElement(tag);
  heading.innerHTML = blockParent.innerHTML;
  blockParent.replaceWith(heading);
}

export default function MarkdownEditor({
  value,
  onChange,
  placeholder = "在这里写文章…\n\n就像写微信公众号，工具栏一键加粗、标题、图片。",
  minHeight = 500,
  imageUploader,
}: MarkdownEditorProps) {
  const [uploading, setUploading] = useState(false);
  const editableRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const suppressNextInput = useRef(false);

  // value 变化 → 把 MD 渲染到 contentEditable
  useEffect(() => {
    if (suppressNextInput.current) {
      suppressNextInput.current = false;
      return;
    }
    const el = editableRef.current;
    if (!el) return;
    const newHtml = mdToHtml(value || "").trim();
    if (newHtml && el.innerHTML !== newHtml) {
      el.innerHTML = mdToHtml(value || "");
    }
    if (!value && el.innerHTML !== "") {
      el.innerHTML = "";
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // contentEditable input → innerHTML → turndown → onChange
  const handleEditableInput = useCallback(() => {
    const el = editableRef.current;
    if (!el) return;
    suppressNextInput.current = true;
    const md = turndown.turndown(el.innerHTML);
    onChange(md);
  }, [onChange]);

  const execTool = useCallback((tool: string) => {
    editableRef.current?.focus();
    switch (tool) {
      case "bold":
        wrapSelection("strong");
        break;
      case "italic":
        wrapSelection("em");
        break;
      case "code":
        wrapSelection("code");
        break;
      case "h2":
        setLineTag("h2");
        break;
      case "h3":
        setLineTag("h3");
        break;
      case "quote":
        setLineTag("blockquote");
        break;
      case "ul":
        setLineTag("ul");
        break;
      case "ol":
        setLineTag("ol");
        break;
      case "link":
        insertHtmlAtSelection('<a href="https://">链接文字</a>');
        break;
      case "image":
        insertHtmlAtSelection('<img src="https://" alt="图片" />');
        break;
      case "hr":
        insertHtmlAtSelection("<hr />");
        break;
      case "table":
        insertHtmlAtSelection(
          '<table class="editor-table"><thead><tr><th>列1</th><th>列2</th><th>列3</th></tr></thead><tbody><tr><td>A</td><td>B</td><td>C</td></tr><tr><td>D</td><td>E</td><td>F</td></tr></tbody></table>'
        );
        break;
    }
    setTimeout(handleEditableInput, 0);
  }, [handleEditableInput]);

  // 图片上传
  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !imageUploader) return;
    setUploading(true);
    try {
      const url = await imageUploader(file);
      editableRef.current?.focus();
      insertHtmlAtSelection(`<img src="${url}" alt="" />`);
      handleEditableInput();
    } catch {
      alert("图片上传失败");
    } finally {
      setUploading(false);
      if (e.target) e.target.value = "";
    }
  };

  const tools = [
    { icon: "B", label: "加粗", tool: "bold" },
    { icon: "I", label: "斜体", tool: "italic" },
    { icon: "H", label: "标题", tool: "h2" },
    { icon: "h3", label: "小标题", tool: "h3" },
    { icon: "❝", label: "引用", tool: "quote" },
    { icon: "•", label: "无序列表", tool: "ul" },
    { icon: "1.", label: "有序列表", tool: "ol" },
    { icon: "🔗", label: "链接", tool: "link" },
    { icon: "🖼️", label: "图片", tool: "image" },
    { icon: "</>", label: "行内代码", tool: "code" },
    { icon: "—", label: "分隔线", tool: "hr" },
    { icon: "⊞", label: "表格", tool: "table" },
  ];

  const placeholderCls = !value ? 'before:content-[attr(data-placeholder)] before:text-gray-400 before:pointer-events-none' : "";

  return (
    <div className="border dark:border-gray-600 rounded-lg overflow-hidden bg-white dark:bg-gray-900">
      {/* 工具栏 */}
      <div className="flex items-center flex-wrap gap-1 px-2 py-1.5 border-b dark:border-gray-600 bg-gray-50 dark:bg-gray-800">
        {tools.map((t) => (
          <button
            key={t.label}
            type="button"
            title={t.label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execTool(t.tool)}
            className="px-2 py-1 text-xs font-medium rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 min-w-[28px] text-center transition-colors"
          >
            {t.icon}
          </button>
        ))}
        {imageUploader && (
          <>
            <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-1" />
            <button
              type="button"
              title="上传图片到服务器"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="px-2 py-1 text-xs font-medium rounded bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 min-w-[28px] text-center transition-colors disabled:opacity-50"
            >
              {uploading ? "…" : "⬆️"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUploadImage}
            />
          </>
        )}
      </div>

      {/* 编辑区：只有一个 contentEditable — 公众号式 */}
      <div
        ref={editableRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={handleEditableInput}
        onBlur={handleEditableInput}
        spellCheck={false}
        className={`prose-mdx w-full outline-none px-4 py-4 overflow-auto ${placeholderCls}`}
        style={{ minHeight }}
      />
    </div>
  );
}
