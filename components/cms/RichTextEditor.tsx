"use client";

import { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyleKit } from "@tiptap/extension-text-style";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import { TableKit } from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";

import { markdownToHtml } from "@/lib/markdown-import";
import { Callout, Indent } from "./extensions";

interface Props {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  stickyTopClass?: string;
}

const inputClass =
  "rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-yellow-500";

const btnClass =
  "rounded-lg border border-transparent px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100";

const FONT_GROUPS = [
  {
    label: "Classic / System",
    fonts: [
      "Arial",
      "Times New Roman",
      "Georgia",
      "Courier New",
      "Verdana",
      "Tahoma",
      "Trebuchet MS",
      "Garamond",
      "Palatino Linotype",
      "Impact",
    ],
  },
  {
    label: "Editorial / Web",
    fonts: [
      "Lora",
      "Merriweather",
      "Playfair Display",
      "Source Serif 4",
      "Libre Baskerville",
      "Inter",
      "Roboto",
    ],
  },
  {
    label: "Devanagari",
    fonts: ["Noto Serif Devanagari"],
  },
];

const SHAPES = [
  { label: "Circle", src: "/shapes/circle.svg" },
  { label: "Rectangle", src: "/shapes/rectangle.svg" },
  { label: "Arrow", src: "/shapes/arrow.svg" },
  { label: "Star", src: "/shapes/star.svg" },
  { label: "Diamond", src: "/shapes/diamond.svg" },
  { label: "Check", src: "/shapes/check.svg" },
];

function fontCssValue(font: string) {
  const generic =
    font === "Courier New"
      ? "monospace"
      : ["Arial", "Verdana", "Tahoma", "Trebuchet MS", "Impact", "Inter", "Roboto"].includes(
          font
        )
      ? "sans-serif"
      : "serif";
  return `'${font}', ${generic}`;
}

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
  stickyTopClass = "top-[76px]",
}: Props) {
  const [, setTick] = useState(0);
  const [importOpen, setImportOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<"table" | "shapes" | null>(null);
  const [markdownInput, setMarkdownInput] = useState("");
  const [textColor, setTextColor] = useState("#1e293b");
  const [highlightColor, setHighlightColor] = useState("#fef08a");
  const [uploading, setUploading] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);

  async function uploadAndInsert(file: File) {
    setUploading(true);
    setEditorError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/cms/upload", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Image upload failed.");
      }
      editor
        ?.chain()
        .focus()
        .setImage({ src: data.url, alt: file.name || "Image" })
        .run();
    } catch (error) {
      setEditorError((error as Error).message || "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false },
      }),
      TextStyleKit,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder }),
      TableKit,
      Image.configure({ inline: false, allowBase64: false }),
      Indent,
      Callout,
    ],
    content: value || "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "prose prose-lg max-w-none min-h-[320px] px-4 py-3 outline-none focus:outline-none prose-headings:text-center prose-headings:font-bold prose-p:leading-8 prose-a:text-yellow-700",
      },
      handlePaste: (_view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        for (const item of Array.from(items)) {
          if (item.type.startsWith("image/")) {
            const file = item.getAsFile();
            if (file) {
              event.preventDefault();
              void uploadAndInsert(file);
              return true;
            }
          }
        }
        return false;
      },
      handleDrop: (_view, event) => {
        const files = event.dataTransfer?.files;
        const image = files
          ? Array.from(files).find((file) => file.type.startsWith("image/"))
          : undefined;
        if (image) {
          event.preventDefault();
          void uploadAndInsert(image);
          return true;
        }
        return false;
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
    if (mode === "replace") editor.commands.setContent(html);
    else editor.commands.insertContent(html);
    setMarkdownInput("");
    setImportOpen(false);
  }

  async function pasteImageFromClipboard() {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith("image/"));
        if (type) {
          const blob = await item.getType(type);
          await uploadAndInsert(
            new File([blob], "pasted-image.png", { type })
          );
          return;
        }
      }
      setEditorError("No image on your clipboard. Copy an image first.");
    } catch {
      setEditorError("Press Ctrl+V (or Cmd+V) inside the editor to paste an image.");
    }
  }

  const currentFont =
    (editor.getAttributes("textStyle").fontFamily as string | undefined)
      ?.replace(/^['"]|['"]$/g, "")
      .split(",")[0]
      .trim() || "";

  const headingLevel = editor.isActive("heading", { level: 1 })
    ? "1"
    : editor.isActive("heading", { level: 2 })
    ? "2"
    : editor.isActive("heading", { level: 3 })
    ? "3"
    : "p";

  return (
    <div className="rounded-xl border border-slate-300 bg-white">
      <div
        className={`sticky ${stickyTopClass} z-40 rounded-t-xl border-b border-slate-200 bg-slate-50/95 p-2 shadow-sm backdrop-blur`}
      >
        <div className="flex flex-wrap items-center gap-1">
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
            aria-label="Font family"
            className={`${inputClass} max-w-[190px]`}
            value={currentFont}
            onChange={(e) => {
              if (!e.target.value) editor.chain().focus().unsetFontFamily().run();
              else
                editor
                  .chain()
                  .focus()
                  .setFontFamily(fontCssValue(e.target.value))
                  .run();
            }}
          >
            <option value="">Font</option>
            {FONT_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.fonts.map((font) => (
                  <option key={font} value={font}>
                    {font}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <select
            aria-label="Font size"
            className={inputClass}
            defaultValue=""
            onChange={(e) => {
              if (!e.target.value) editor.chain().focus().unsetFontSize().run();
              else editor.chain().focus().setFontSize(e.target.value).run();
            }}
          >
            <option value="">Size</option>
            {["12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px", "40px"].map(
              (size) => (
                <option key={size} value={size}>
                  {parseInt(size, 10)}
                </option>
              )
            )}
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
          <ToolButton
            label="⚖"
            title="Justify"
            active={editor.isActive({ textAlign: "justify" })}
            onClick={() => editor.chain().focus().setTextAlign("justify").run()}
          />
          <ToolButton
            label="⇤"
            title="Decrease indent"
            onClick={() => editor.chain().focus().decreaseIndent().run()}
          />
          <ToolButton
            label="⇥"
            title="Increase indent"
            onClick={() => editor.chain().focus().increaseIndent().run()}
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
            label="❝ Quote"
            title="Block quote"
            active={editor.isActive("blockquote")}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          />
          <ToolButton
            label="Note"
            title="Insert callout box"
            active={editor.isActive("callout")}
            onClick={() => editor.chain().focus().insertCallout().run()}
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
          <ToolButton
            label="―"
            title="Horizontal divider"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
          />

          <span className="mx-1 h-5 w-px bg-slate-300" />

          <ToolButton
            label="▦ Table▾"
            title="Insert or edit table"
            active={openMenu === "table"}
            onClick={() =>
              setOpenMenu((menu) => (menu === "table" ? null : "table"))
            }
          />
          <ToolButton
            label="⬡ Shapes▾"
            title="Insert shapes"
            active={openMenu === "shapes"}
            onClick={() =>
              setOpenMenu((menu) => (menu === "shapes" ? null : "shapes"))
            }
          />

          <label
            title="Insert image from your device"
            className="cursor-pointer rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            {uploading ? "Uploading…" : "🖼 Image"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void uploadAndInsert(file);
                e.target.value = "";
              }}
            />
          </label>
          <ToolButton
            label="📋 Paste img"
            title="Paste an image from clipboard (or press Ctrl+V)"
            onClick={() => void pasteImageFromClipboard()}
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
          <ToolButton
            label="📄 .md"
            title="Paste or import a Markdown file"
            active={importOpen}
            onClick={() => setImportOpen((open) => !open)}
          />
        </div>

        {openMenu === "table" && (
          <div className="mt-2 flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-2">
            <ToolButton
              label="+ 3×3 table"
              title="Insert table"
              onClick={() => {
                editor
                  .chain()
                  .focus()
                  .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                  .run();
                setOpenMenu(null);
              }}
            />
            <ToolButton
              label="+ Row"
              title="Add row"
              onClick={() => {
                editor.chain().focus().addRowAfter().run();
                setOpenMenu(null);
              }}
            />
            <ToolButton
              label="+ Column"
              title="Add column"
              onClick={() => {
                editor.chain().focus().addColumnAfter().run();
                setOpenMenu(null);
              }}
            />
            <ToolButton
              label="− Row"
              title="Delete row"
              onClick={() => {
                editor.chain().focus().deleteRow().run();
                setOpenMenu(null);
              }}
            />
            <ToolButton
              label="− Column"
              title="Delete column"
              onClick={() => {
                editor.chain().focus().deleteColumn().run();
                setOpenMenu(null);
              }}
            />
            <ToolButton
              label="Delete table"
              title="Delete table"
              onClick={() => {
                editor.chain().focus().deleteTable().run();
                setOpenMenu(null);
              }}
            />
          </div>
        )}

        {openMenu === "shapes" && (
          <div className="mt-2 flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-2">
            {SHAPES.map((shape) => (
              <button
                key={shape.src}
                type="button"
                title={`Insert ${shape.label}`}
                onClick={() => {
                  editor
                    .chain()
                    .focus()
                    .setImage({ src: shape.src, alt: shape.label })
                    .run();
                  setOpenMenu(null);
                }}
                className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 p-1.5 text-[11px] text-slate-700 hover:border-yellow-500 hover:bg-yellow-50"
              >
                <img src={shape.src} alt={shape.label} className="h-8 w-10 object-contain" />
                {shape.label}
              </button>
            ))}
          </div>
        )}

        {uploading && (
          <p className="mt-2 text-xs text-slate-600">Uploading image…</p>
        )}
        {editorError && (
          <p className="mt-2 text-xs text-red-700">{editorError}</p>
        )}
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
