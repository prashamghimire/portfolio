"use client";

import { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyleKit } from "@tiptap/extension-text-style";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";

import { markdownToHtml } from "@/lib/markdown-import";

interface Props {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

const inputClass =
  "rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-yellow-500";

const btnClass =
  "rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100";

function ToolButton({
  label,
  title,
  active,
  onClick,
  disabled,
}: {
  label: string;
  title: string;
  active?: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`${btnClass} ${
        active ? "bg-slate-900 text-white hover:bg-slate-800" : ""
      } disabled:opacity-40`}
    >
      {label}
    </button>
  );
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Start writing…",
}: Props) {
  const [, setTick] = useState(0);
  const [importOpen, setImportOpen] = useState(false);
  const [markdownInput, setMarkdownInput] = useState("");
  const [textColor, setTextColor] = useState("#1e293b");
  const [highlightColor, setHighlightColor] = useState("#fef08a");

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false },
      }),
      TextStyleKit,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder }),
    ],
    content: value || "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "prose prose-lg max-w-none min-h-[320px] px-4 py-3 outline-none focus:outline-none prose-headings:text-center prose-headings:font-bold prose-p:leading-8 prose-a:text-yellow-700",
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
    onSelectionUpdate: () => setTick((n) => n + 1),
    onTransaction: () => setTick((n) => n + 1),
  });

  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [editor, value]);

  if (!editor) {
    return (
      <div className="rounded-xl border border-slate-300 bg-white p-4 text-sm text-slate-500">
        Loading editor…
      </div>
    );
  }

  function applyMarkdown(mode: "insert" | "replace") {
    if (!editor || !markdownInput.trim()) return;
    const html = markdownToHtml(markdownInput);
    if (mode === "replace") {
      editor.commands.setContent(html);
    } else {
      editor.commands.insertContent(html);
    }
    setMarkdownInput("");
    setImportOpen(false);
  }

  const headingLevel = editor.isActive("heading", { level: 1 })
    ? "1"
    : editor.isActive("heading", { level: 2 })
    ? "2"
    : editor.isActive("heading", { level: 3 })
    ? "3"
    : "p";

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 p-2">
        <select
          aria-label="Text style"
          className={inputClass}
          value={headingLevel}
          onChange={(e) => {
            const level = e.target.value;
            if (level === "p") editor.chain().focus().setParagraph().run();
            else
              editor
                .chain()
                .focus()
                .toggleHeading({ level: Number(level) as 1 | 2 | 3 })
                .run();
          }}
        >
          <option value="p">Paragraph</option>
          <option value="1">Heading 1</option>
          <option value="2">Heading 2</option>
          <option value="3">Heading 3</option>
        </select>

        <select
          aria-label="Font size"
          className={inputClass}
          defaultValue=""
          onChange={(e) => {
            if (!e.target.value) {
              editor.chain().focus().unsetFontSize().run();
            } else {
              editor.chain().focus().setFontSize(e.target.value).run();
            }
          }}
        >
          <option value="">Size</option>
          <option value="12px">12</option>
          <option value="14px">14</option>
          <option value="16px">16</option>
          <option value="18px">18</option>
          <option value="20px">20</option>
          <option value="24px">24</option>
          <option value="28px">28</option>
          <option value="32px">32</option>
        </select>

        <select
          aria-label="Font family"
          className={inputClass}
          defaultValue=""
          onChange={(e) => {
            if (!e.target.value) {
              editor.chain().focus().unsetFontFamily().run();
            } else {
              editor.chain().focus().setFontFamily(e.target.value).run();
            }
          }}
        >
          <option value="">Font</option>
          <option value="Georgia, serif">Georgia</option>
          <option value="Arial, sans-serif">Arial</option>
          <option value="'Courier New', monospace">Courier New</option>
        </select>

        <span className="mx-1 h-5 w-px bg-slate-300" />

        <ToolButton
          label="B"
          title="Bold"
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        />
        <ToolButton
          label="I"
          title="Italic"
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        />
        <ToolButton
          label="U"
          title="Underline"
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        />
        <ToolButton
          label="S"
          title="Strikethrough"
          active={editor.isActive("strike")}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        />

        <label
          title="Font colour"
          className="flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          A
          <input
            type="color"
            value={textColor}
            onChange={(e) => {
              setTextColor(e.target.value);
              editor.chain().focus().setColor(e.target.value).run();
            }}
            className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
          />
        </label>
        <ToolButton
          title="Clear font colour"
          label="A×"
          onClick={() => editor.chain().focus().unsetColor().run()}
        />

        <label
          title="Highlight / background colour"
          className="flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          🖍
          <input
            type="color"
            value={highlightColor}
            onChange={(e) => {
              setHighlightColor(e.target.value);
              editor.chain().focus().setBackgroundColor(e.target.value).run();
            }}
            className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
          />
        </label>
        <ToolButton
          title="Clear highlight"
          label="🖍×"
          onClick={() => editor.chain().focus().unsetBackgroundColor().run()}
        />

        <span className="mx-1 h-5 w-px bg-slate-300" />

        <ToolButton
          label="• List"
          title="Bullet list"
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        />
        <ToolButton
          label="1. List"
          title="Numbered list"
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        />
        <ToolButton
          label="❝"
          title="Quote"
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        />
        <ToolButton
          label="Code"
          title="Code block"
          active={editor.isActive("codeBlock")}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        />
        <ToolButton
          label="Link"
          title="Add or remove link"
          active={editor.isActive("link")}
          onClick={() => {
            if (editor.isActive("link")) {
              editor.chain().focus().unsetLink().run();
              return;
            }
            const url = window.prompt("Link URL (https://…)");
            if (url) editor.chain().focus().setLink({ href: url }).run();
          }}
        />

        <span className="mx-1 h-5 w-px bg-slate-300" />

        <ToolButton
          label="≡"
          title="Align left"
          active={editor.isActive({ textAlign: "left" })}
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
        />
        <ToolButton
          label="☰"
          title="Align center"
          active={editor.isActive({ textAlign: "center" })}
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
        />
        <ToolButton
          label="≣"
          title="Align right"
          active={editor.isActive({ textAlign: "right" })}
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
        />

        <span className="mx-1 h-5 w-px bg-slate-300" />

        <ToolButton
          label="↶"
          title="Undo"
          onClick={() => editor.chain().focus().undo().run()}
        />
        <ToolButton
          label="↷"
          title="Redo"
          onClick={() => editor.chain().focus().redo().run()}
        />

        <span className="mx-1 h-5 w-px bg-slate-300" />

        <ToolButton
          label="📄 .md"
          title="Paste or import a Markdown file"
          active={importOpen}
          onClick={() => setImportOpen((open) => !open)}
        />
      </div>

      {importOpen && (
        <div className="border-b border-slate-200 bg-yellow-50 p-4">
          <p className="text-xs font-semibold text-slate-800">
            Paste Markdown or import a .md file
          </p>
          <textarea
            value={markdownInput}
            onChange={(e) => setMarkdownInput(e.target.value)}
            rows={6}
            placeholder="# Paste your .md file content here…"
            className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-mono text-xs text-slate-900 outline-none focus:border-yellow-500"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyMarkdown("insert")}
              disabled={!markdownInput.trim()}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              Insert at cursor
            </button>
            <button
              type="button"
              onClick={() => applyMarkdown("replace")}
              disabled={!markdownInput.trim()}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
            >
              Replace whole body
            </button>
            <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              Choose .md file
              <input
                type="file"
                accept=".md,.markdown,text/markdown,text/plain"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) setMarkdownInput(await file.text());
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  );
}
