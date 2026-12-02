"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import MarkdownPreview from "./MarkdownPreview";

type Mode = "source" | "split" | "preview";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: number;
  /** 可选：提供后工具栏出现「上传图片」按钮，上传成功自动插入 Markdown 图片语法 */
  imageUploader?: (file: File) => Promise<string>;
}

/**
 * Markdown 编辑器 —— 工具栏 + 源码 + 实时预览（三模式切换）。
 * 像 Typora / 公众号编辑器那样，边写边看最终效果。
 */
export default function MarkdownEditor({
  value,
  onChange,
  placeholder = "开始写正文…\n\n支持 Markdown 语法，右侧实时预览最终排版效果。",
  minHeight = 480,
  imageUploader,
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<Mode>("split");
  const [uploading, setUploading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 工具栏按钮定义：icon + label + 插入行为
  const tools: {
    icon: string;
    label: string;
    /** 在光标位置插入的逻辑 */
    insert: (text: string, selStart: number, selEnd: number) => { text: string; cursorOffset?: number };
  }[] = [
    {
      icon: "B",
      label: "加粗",
      insert: (text, s, e) => wrap(text, s, e, "**", "**"),
    },
    {
      icon: "I",
      label: "斜体",
      insert: (text, s, e) => wrap(text, s, e, "*", "*"),
    },
    {
      icon: "H",
      label: "标题",
      insert: (text, s, e) => prefixLine(text, s, e, "## "),
    },
    {
      icon: "🔗",
      label: "链接",
      insert: (text, s, e) => {
        const selected = text.slice(s, e) || "链接文字";
        const url = "https://";
        const before = text.slice(0, s);
        const after = text.slice(e);
        const newText = `${before}[${selected}](${url})${after}`;
        return { text: newText, cursorOffset: before.length + selected.length + 3 };
      },
    },
    {
      icon: "🖼️",
      label: "图片",
      insert: (text, s, e) => {
        const selected = text.slice(s, e) || "图片描述";
        const url = "https://";
        const before = text.slice(0, s);
        const after = text.slice(e);
        const newText = `${before}![${selected}](${url})\n${after}`;
        return { text: newText, cursorOffset: before.length + selected.length + 4 };
      },
    },
    {
      icon: "•",
      label: "无序列表",
      insert: (text, s, e) => prefixLine(text, s, e, "- "),
    },
    {
      icon: "1.",
      label: "有序列表",
      insert: (text, s, e) => prefixLine(text, s, e, "1. "),
    },
    {
      icon: "❝",
      label: "引用",
      insert: (text, s, e) => prefixLine(text, s, e, "> "),
    },
    {
      icon: "</>",
      label: "代码",
      insert: (text, s, e) => wrap(text, s, e, "`", "`"),
    },
    {
      icon: "{ }",
      label: "代码块",
      insert: (text, s, e) => {
        const before = text.slice(0, s);
        const block = text.slice(s, e) || "在此粘贴代码";
        const after = text.slice(e);
        const newText = `${before}\n\`\`\`\n${block}\n\`\`\`\n${after}`;
        return { text: newText };
      },
    },
    {
      icon: "—",
      label: "分隔线",
      insert: (text, s, e) => {
        const before = text.slice(0, s).replace(/\s*$/, "");
        const after = text.slice(e).replace(/^\s*/, "");
        const joiner = before && !before.endsWith("\n") ? "\n" : "";
        const joiner2 = after && !after.startsWith("\n") ? "\n" : "";
        return { text: `${before}${joiner}\n---\n${joiner2}${after}` };
      },
    },
    {
      icon: "⊞",
      label: "表格",
      insert: (text, s, e) => {
        const before = text.slice(0, s);
        const after = text.slice(e);
        const table = `\n| 列1 | 列2 | 列3 |\n| --- | --- | --- |\n| A   | B   | C   |\n`;
        return { text: `${before}${table}${after}` };
      },
    },
  ];

  const applyTool = useCallback(
    (tool: (typeof tools)[number]) => {
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const result = tool.insert(value, start, end);
      onChange(result.text);
      // 光标定位
      requestAnimationFrame(() => {
        if (!ta) return;
        const offset = result.cursorOffset ?? start;
        const pos = offset;
        ta.focus();
        ta.setSelectionRange(pos, pos);
      });
    },
    [value, onChange]
  );

  // Tab 键插入两个空格
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const newVal = value.slice(0, start) + "  " + value.slice(end);
      onChange(newVal);
      requestAnimationFrame(() => {
        ta.setSelectionRange(start + 2, start + 2);
      });
    }
  };

  // 上传图片 → 拿到 URL → 插入 Markdown 图片语法到光标位置
  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !imageUploader) return;
    setUploading(true);
    try {
      const url = await imageUploader(file);
      const ta = textareaRef.current;
      if (ta) {
        const start = ta.selectionStart ?? 0;
        const end = ta.selectionEnd ?? 0;
        const before = value.slice(0, start);
        const after = value.slice(end);
        const insert = `\n![图片](${url})\n`;
        onChange(`${before}${insert}${after}`);
        requestAnimationFrame(() => {
          const pos = before.length + insert.length;
          ta.focus();
          ta.setSelectionRange(pos, pos);
        });
      }
    } catch {
      alert("图片上传失败");
    } finally {
      setUploading(false);
      if (e.target) e.target.value = "";
    }
  };

  const heightStyle = { minHeight: `${minHeight}px` };

  return (
    <div className="border dark:border-gray-600 rounded-lg overflow-hidden bg-white dark:bg-gray-900">
      {/* 工具栏 */}
      <div className="flex items-center flex-wrap gap-1 px-2 py-1.5 border-b dark:border-gray-600 bg-gray-50 dark:bg-gray-800">
        {tools.map((tool) => (
          <button
            key={tool.label}
            type="button"
            title={tool.label}
            onClick={() => applyTool(tool)}
            className="px-2 py-1 text-xs font-medium rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 min-w-[28px] text-center transition-colors"
          >
            {tool.icon}
          </button>
        ))}
        {imageUploader && (
          <>
            <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-1" />
            <button
              type="button"
              title="上传图片到服务器"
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
          {([
            { v: "source", l: "源码" },
            { v: "split", l: "分屏" },
            { v: "preview", l: "预览" },
          ] as { v: Mode; l: string }[]).map((m) => (
            <button
              key={m.v}
              type="button"
              onClick={() => setMode(m.v)}
              className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                mode === m.v
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600"
              }`}
            >
              {m.l}
            </button>
          ))}
        </div>
      </div>

      {/* 编辑区 */}
      <div className="flex flex-col md:flex-row">
        {(mode === "source" || mode === "split") && (
          <div
            className={`relative ${
              mode === "split" ? "md:flex-1 md:border-r dark:md:border-gray-600" : "flex-1"
            }`}
            style={heightStyle}
          >
            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              spellCheck={false}
              className="w-full h-full block resize-none p-4 text-[15px] leading-[1.75] font-mono bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 placeholder-gray-400 outline-none"
              style={{ minHeight: `${minHeight}px` }}
            />
          </div>
        )}
        {(mode === "preview" || mode === "split") && (
          <div
            className={`overflow-auto bg-gray-50 dark:bg-gray-900 ${
              mode === "split" ? "md:flex-1" : "flex-1"
            }`}
            style={{ minHeight: `${minHeight}px`, maxHeight: `${minHeight + 200}px` }}
          >
            <div className="px-4 py-3">
              <MarkdownPreview source={value} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ---- 辅助函数 ----

/** 选中内容前后包裹 */
function wrap(
  text: string,
  selStart: number,
  selEnd: number,
  before: string,
  after: string
) {
  const selected = text.slice(selStart, selEnd);
  const newText =
    text.slice(0, selStart) + before + selected + after + text.slice(selEnd);
  return {
    text: newText,
    cursorOffset: selStart + before.length + selected.length + after.length,
  };
}

/** 给选中内容所在行的开头加前缀（如 ##、-、>） */
function prefixLine(
  text: string,
  selStart: number,
  selEnd: number,
  prefix: string
) {
  const lineStart = text.lastIndexOf("\n", selStart - 1) + 1;
  const before = text.slice(0, lineStart);
  const lineContent = text.slice(lineStart, selEnd);
  const after = text.slice(selEnd);

  // 如果已经加过相同前缀则移除（切换）
  if (lineContent.startsWith(prefix)) {
    return {
      text: before + lineContent.slice(prefix.length) + after,
      cursorOffset: lineStart + lineContent.length - prefix.length,
    };
  }

  return {
    text: before + prefix + lineContent + after,
    cursorOffset: selStart + prefix.length,
  };
}
