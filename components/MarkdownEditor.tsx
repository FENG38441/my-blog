"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import TurndownService from "turndown";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: number;
  /** 可选：提供后工具栏出现「上传图片」按钮 */
  imageUploader?: (file: File) => Promise<string>;
}

// Turndown 配置 → HTML → Markdown
const turndown = new TurndownService({
  headingStyle: "atx",
  bulletListMarker: "-",
  codeBlockStyle: "fenced",
});

/** 极简 Markdown → HTML（仅处理工具栏常见语法，足够初始化） */
function mdToHtml(md: string): string {
  let html = md;

  // 代码块 ```lang\n...\n```
  html = html.replace(/```([a-z]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    return `<pre><code class="language-${lang}">${escapeHtml(code)}</code></pre>`;
  });

  // 行内代码 `...`
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

  // 图片 ![alt](url)
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />');

  // 链接 [text](url)
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

  // 表格（简单版，只处理标准管道表格）
  const tableRegex = /\|(.+)\|\n\|[-:|\s]+\|\n([\s\S]+?)(?:\n\n|$)/g;
  html = html.replace(tableRegex, (_m, header, body) => {
    const headCells = header.split("|").map((s: string) => s.trim()).filter(Boolean);
    const rows = body.trim().split("\n").map((row: string) =>
      row.split("|").map((s: string) => s.trim()).filter(Boolean)
    );
    let t = "<table><thead><tr>";
    headCells.forEach((c: string) => (t += `<th>${c}</th>`));
    t += "</tr></thead><tbody>";
    rows.forEach((row: string[]) => {
      t += "<tr>";
      row.forEach((c: string) => (t += `<td>${c}</td>`));
      t += "</tr>";
    });
    t += "</tbody></table>";
    return t;
  });

  // 分隔线
  html = html.replace(/^---+$/gm, "<hr />");

  // 标题 # ~ ######
  html = html.replace(/^(#{1,6})\s+(.+)$/gm, (_m, hashes, text) => {
    const lvl = hashes.length;
    return `<h${lvl}>${text}</h${lvl}>`;
  });

  // 引用 >
  html = html.replace(/^>\s+(.+)$/gm, "<blockquote>$1</blockquote>");

  // 有序列表 1. xxx
  html = html.replace(/^\d+\.\s+(.+)$/gm, "<li>$1</li>");
  // 无序列表 - xxx / * xxx
  html = html.replace(/^[-*]\s+(.+)$/gm, "<li>$1</li>");

  // 把连续 <li> 包成 <ul>/<ol>
  html = html.replace(/((?:<li>.*<\/li>\n?)+)/g, (lis) => {
    // 检测是否有序：lis 里有 start attribute? 简化处理：统一 ul
    return `<ul>${lis}</ul>`;
  });

  // 加粗 **text** / __text__
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/__([^_]+)__/g, "<strong>$1</strong>");

  // 斜体 *text* / _text_
  html = html.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
  html = html.replace(/_([^_\n]+)_/g, "<em>$1</em>");

  // 换行：把 \n\n 变 <p>，单个 \n 变 <br>
  const paragraphs = html.split(/\n\n+/);
  html = paragraphs
    .map((p) => {
      p = p.trim();
      if (!p) return "";
      // 跳过已经是块级元素开头的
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

/** 把选区用标签包裹（或整个段落） */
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
    // istanbul ignore next
  } catch (_e) {
    /* noop: 选区包裹失败时静默 */
  }
}

/** 把选区所在行变成某标签（标题 H1~H6 / 引用 blockquote / 列表项） */
function setLineTag(tag: string) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);

  // 找最近的块级父节点
  const blockParent = range.startContainer.parentElement?.closest(
    "p, h1, h2, h3, h4, h5, h6, li, blockquote"
  );
  if (!blockParent) return;

  if (tag === "ul" || tag === "ol") {
    // 变成列表项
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

  // H1~H6
  const heading = document.createElement(tag);
  heading.innerHTML = blockParent.innerHTML;
  blockParent.replaceWith(heading);
}

// ---- 工具栏按钮定义（已迁移到 execTool 里的 switch case，此处保留空壳占位） ----
const TOOLS: never[] = [];

export default function MarkdownEditor({
  value,
  onChange,
  placeholder = "在这里写文章…\n\n就像写微信公众号，左边工具栏一键加粗、标题、图片。",
  minHeight = 500,
  imageUploader,
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<"wysiwyg" | "source">("wysiwyg");
  const editableRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const suppressNextInput = useRef(false);

  // value 改变时 → 把 MD 渲染到 contentEditable
  useEffect(() => {
    if (mode !== "wysiwyg") return;
    if (suppressNextInput.current) {
      suppressNextInput.current = false;
      return;
    }
    const el = editableRef.current;
    if (!el) return;
    // 只在内容确实不同时才覆盖（避免光标跳走）
    const currentHtml = el.innerHTML.replace(/<br\s*\/?>/gi, "").replace(/\s+/g, " ").trim();
    const newHtml = mdToHtml(value || "").trim();
    if (currentHtml !== newHtml && !(el.innerHTML === "<br>" && !value)) {
      el.innerHTML = mdToHtml(value || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // contentEditable input → innerHTML → turndown → onChange
  const handleEditableInput = useCallback(() => {
    if (mode !== "wysiwyg") return;
    const el = editableRef.current;
    if (!el) return;
    suppressNextInput.current = true;
    const md = turndown.turndown(el.innerHTML);
    onChange(md);
  }, [mode, onChange]);

  // 工具栏操作（wysiwyg 模式）
  const [, forceUpdate] = useState(0);

  const execTool = useCallback((tool: string) => {
    // 让 contentEditable 先 focus 恢复选区
    if (mode === "wysiwyg") editableRef.current?.focus();
    forceUpdate((n) => n + 1);

    switch (tool) {
      case "bold":
        if (mode === "wysiwyg") wrapSelection("strong");
        else applySourceWrap("**", "**");
        break;
      case "italic":
        if (mode === "wysiwyg") wrapSelection("em");
        else applySourceWrap("*", "*");
        break;
      case "h2":
        if (mode === "wysiwyg") setLineTag("h2");
        else applySourcePrefix("## ");
        break;
      case "h3":
        if (mode === "wysiwyg") setLineTag("h3");
        else applySourcePrefix("### ");
        break;
      case "quote":
        if (mode === "wysiwyg") setLineTag("blockquote");
        else applySourcePrefix("> ");
        break;
      case "ul":
        if (mode === "wysiwyg") setLineTag("ul");
        else applySourcePrefix("- ");
        break;
      case "ol":
        if (mode === "wysiwyg") setLineTag("ol");
        else applySourcePrefix("1. ");
        break;
      case "code":
        if (mode === "wysiwyg") wrapSelection("code");
        else applySourceWrap("`", "`");
        break;
      case "link":
        if (mode === "wysiwyg") insertHtmlAtSelection('<a href="https://">链接文字</a>');
        else applySourceInsert("[链接文字](https://)");
        break;
      case "image":
        if (mode === "wysiwyg") insertHtmlAtSelection('<img src="https://" alt="图片" />');
        else applySourceInsert("![图片](https://)");
        break;
      case "hr":
        if (mode === "wysiwyg") insertHtmlAtSelection("<hr />");
        else applySourceInsert("\n---\n");
        break;
      case "table":
        if (mode === "wysiwyg")
          insertHtmlAtSelection(
            '<table class="editor-table"><thead><tr><th>列1</th><th>列2</th><th>列3</th></tr></thead><tbody><tr><td>A</td><td>B</td><td>C</td></tr><tr><td>D</td><td>E</td><td>F</td></tr></tbody></table>'
          );
        else applySourceInsert("\n| 列1 | 列2 | 列3 |\n| --- | --- | --- |\n| A | B | C |\n");
        break;
    }
    // 操作完同步 Markdown
    setTimeout(handleEditableInput, 0);
  }, [mode, handleEditableInput]);

  // textarea 模式下的辅助（复用旧逻辑）
  function applySourceWrap(before: string, after: string) {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const sel = value.slice(start, end) || "文字";
    const newValue = value.slice(0, start) + before + sel + after + value.slice(end);
    onChange(newValue);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + before.length, start + before.length + sel.length);
    });
  }
  function applySourcePrefix(prefix: string) {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const newValue = value.slice(0, lineStart) + prefix + value.slice(lineStart);
    onChange(newValue);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + prefix.length, start + prefix.length);
    });
  }
  function applySourceInsert(insert: string) {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const newValue = value.slice(0, start) + insert + value.slice(start);
    onChange(newValue);
    requestAnimationFrame(() => {
      ta.focus();
      const pos = start + insert.length;
      ta.setSelectionRange(pos, pos);
    });
  }

  // 图片上传
  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !imageUploader) return;
    setUploading(true);
    try {
      const url = await imageUploader(file);
      if (mode === "wysiwyg") {
        editableRef.current?.focus();
        insertHtmlAtSelection(`<img src="${url}" alt="" />`);
        handleEditableInput();
      } else {
        const ta = textareaRef.current;
        if (!ta) return;
        const start = ta.selectionStart;
        const insert = `![图片](${url})\n`;
        onChange(value.slice(0, start) + insert + value.slice(start));
      }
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

  const placeholderCls =
    mode === "wysiwyg" && !value
      ? 'before:content-[attr(data-placeholder)] before:text-gray-400 before:pointer-events-none'
      : "";

  return (
    <div className="border dark:border-gray-600 rounded-lg overflow-hidden bg-white dark:bg-gray-900">
      {/* 工具栏 */}
      <div className="flex items-center flex-wrap gap-1 px-2 py-1.5 border-b dark:border-gray-600 bg-gray-50 dark:bg-gray-800">
        {tools.map((t) => (
          <button
            key={t.label}
            type="button"
            title={t.label}
            onMouseDown={(e) => e.preventDefault()} // 阻止选中丢失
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
        <div className="flex-1" />
        {/* 模式切换 */}
        <div className="flex bg-gray-200 dark:bg-gray-700 rounded overflow-hidden">
          <button
            type="button"
            onClick={() => setMode("wysiwyg")}
            className={`px-2.5 py-1 text-xs font-medium transition-colors ${
              mode === "wysiwyg"
                ? "bg-blue-600 text-white"
                : "text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600"
            }`}
          >
            所见即所得
          </button>
          <button
            type="button"
            onClick={() => {
              // 切到 source 时，用当前 contentEditable 的 innerHTML → turndown 同步
              if (mode === "wysiwyg" && editableRef.current) {
                const md = turndown.turndown(editableRef.current.innerHTML);
                if (md !== value) onChange(md);
              }
              setMode("source");
            }}
            className={`px-2.5 py-1 text-xs font-medium transition-colors ${
              mode === "source"
                ? "bg-blue-600 text-white"
                : "text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600"
            }`}
          >
            源码
          </button>
        </div>
      </div>

      {/* 编辑区：只有一个面板！ */}
      {mode === "wysiwyg" ? (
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
      ) : (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          spellCheck={false}
          className="w-full outline-none resize-none p-4 text-[15px] leading-[1.75] font-mono bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 placeholder-gray-400"
          style={{ minHeight }}
        />
      )}

      {/* editor-table 样式在 globals.css 里定义 */}
    </div>
  );
}
