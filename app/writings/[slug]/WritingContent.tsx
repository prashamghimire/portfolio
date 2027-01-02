"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { renderMarkdown } from "@/lib/markdown-render";

interface EditableFields {
  title: string;
  summary: string;
  content: string;
  background: string;
  dedication: string;
}

interface WritingRef {
  slug: string;
  title: string;
  summary?: string;
}

interface Props {
  writing: {
    id: string;
    slug: string;
    title: string;
    summary: string;
    content: string;
    background?: string;
    dedication?: string;
    category: string;
    published: string;
    language: string;
    cover: string | null;
    topics: string[];
  };
  canEdit: boolean;
  initialEditing: boolean;
  initialHtml: string;
  initialReadingTime: number;
  previous: WritingRef | null;
  next: WritingRef | null;
  related: WritingRef[];
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-slate-900 outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-100";

export default function WritingContent({
  writing,
  canEdit,
  initialEditing,
  initialHtml,
  initialReadingTime,
  previous,
  next,
  related,
}: Props) {
  const initialFields: EditableFields = {
    title: writing.title,
    summary: writing.summary,
    content: writing.content,
    background: writing.background || "",
    dedication: writing.dedication || "",
  };

  const [editing, setEditing] = useState(canEdit && initialEditing);
  const [draft, setDraft] = useState<EditableFields>(initialFields);
  const [saved, setSaved] = useState<EditableFields & {
    html: string;
    readingTime: number;
  }>({ ...initialFields, html: initialHtml, readingTime: initialReadingTime });
  const [renderedDraft, setRenderedDraft] = useState({
    content: initialFields.content,
    html: initialHtml,
    readingTime: initialReadingTime,
  });
  const [viewMode, setViewMode] = useState<"write" | "preview">("write");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (draft.content === renderedDraft.content) return;
    let active = true;
    renderMarkdown(draft.content).then((result) => {
      if (active) {
        setRenderedDraft({
          content: draft.content,
          html: result.htmlContent,
          readingTime: result.readingTime,
        });
      }
    });
    return () => {
      active = false;
    };
  }, [draft.content, renderedDraft.content]);

  function update<K extends keyof EditableFields>(
    key: K,
    value: EditableFields[K]
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function cancelEdit() {
    setDraft({
      title: saved.title,
      summary: saved.summary,
      content: saved.content,
      background: saved.background,
      dedication: saved.dedication,
    });
    setViewMode("write");
    setNotice(null);
    setEditing(false);
  }

  async function saveEdit() {
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch(
        `/api/cms/writings/${encodeURIComponent(writing.slug)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Save failed.");
      }
      const rendered = await renderMarkdown(draft.content);
      setSaved({
        ...draft,
        html: rendered.htmlContent,
        readingTime: rendered.readingTime,
      });
      setRenderedDraft({
        content: draft.content,
        html: rendered.htmlContent,
        readingTime: rendered.readingTime,
      });
      setEditing(false);
      setNotice({
        type: "success",
        text: "Saved to GitHub. Your view updates now; visitors see it after Vercel rebuilds.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        text: (error as Error).message || "Could not save changes.",
      });
    } finally {
      setSaving(false);
    }
  }

  const isPoem = writing.category === "Poem";
  const bodyClasses = isPoem
    ? "whitespace-pre-line [&_h1]:text-4xl [&_h1]:font-bold [&_h1]:text-center [&_h1]:mb-10 [&_p]:text-lg [&_p]:leading-8 [&_p]:mb-6"
    : "prose prose-lg max-w-none text-slate-900 prose-headings:text-slate-900 prose-headings:text-center prose-headings:text-5xl prose-headings:font-bold prose-headings:mb-10 prose-p:text-slate-900 prose-p:leading-8 prose-p:mb-4 prose-strong:text-slate-900 prose-li:text-slate-900 prose-a:text-yellow-700";

  return (
    <>
      <section className="max-w-5xl mx-auto px-8 pt-20">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/writings"
            className="text-yellow-600 hover:text-yellow-700 font-medium"
          >
            ← Back to Writings
          </Link>
          {canEdit && !editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="rounded-full border border-yellow-400 bg-yellow-50 px-4 py-1.5 text-sm font-semibold text-yellow-800 hover:bg-yellow-100"
            >
              ✎ Edit
            </button>
          )}
        </div>

        {editing && (
          <div className="mt-6 rounded-2xl border border-yellow-300 bg-yellow-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Edit mode
                </p>
                <p className="text-xs text-slate-600">
                  Only you can see this. Saving commits to GitHub; visitors see
                  the update after Vercel rebuilds.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={saveEdit}
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
                <button
                  type="button"
                  onClick={cancelEdit}
                  disabled={saving}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <Link
                  href="/admin"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Full editor ↗
                </Link>
              </div>
            </div>
            {notice && (
              <p
                className={`mt-3 text-sm font-medium ${
                  notice.type === "error" ? "text-red-700" : "text-green-800"
                }`}
              >
                {notice.text}
              </p>
            )}
          </div>
        )}

        {!editing && notice && (
          <div className="mt-6 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800">
            {notice.text}
          </div>
        )}

        <p className="uppercase tracking-[0.3em] text-yellow-600 text-sm font-semibold mt-10">
          {writing.category}
        </p>

        {editing ? (
          <div className="mt-4 space-y-3">
            <input
              value={draft.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="Title"
              className={`${inputClass} text-3xl font-bold`}
            />
            <textarea
              value={draft.summary}
              onChange={(e) => update("summary", e.target.value)}
              placeholder="Subtitle / summary"
              rows={2}
              className={inputClass}
            />
          </div>
        ) : (
          <>
            <h1 className="text-5xl font-bold text-slate-900 mt-4 leading-tight">
              {saved.title}
            </h1>
            {saved.summary && (
              <p className="mt-4 text-xl text-slate-600 leading-relaxed">
                {saved.summary}
              </p>
            )}
          </>
        )}

        <div className="flex flex-wrap gap-6 mt-8 text-slate-600">
          <span>📅 {formatDate(writing.published)}</span>
          <span>⏱ {(editing ? renderedDraft.readingTime : saved.readingTime)} min read</span>
          <span>🌐 {writing.language}</span>
        </div>
      </section>

      {writing.cover && (
        <section className="max-w-5xl mx-auto px-8 mt-12">
          <img
            src={writing.cover}
            alt={saved.title}
            className="w-full h-105 object-cover rounded-3xl"
          />
        </section>
      )}

      <section className="max-w-5xl mx-auto px-8 mt-10">
        <div className="flex flex-wrap gap-3">
          {writing.topics.map((topic) => (
            <span
              key={topic}
              className="bg-yellow-100 text-yellow-800 px-4 py-2 rounded-full text-sm"
            >
              #{topic}
            </span>
          ))}
        </div>
      </section>

      {(editing || saved.background || saved.dedication) && (
        <section className="max-w-4xl mx-auto px-8 mt-12">
          <div className="bg-white rounded-3xl shadow-md p-8">
            {editing ? (
              <div className="space-y-4">
                <label className="block">
                  <span className="block text-sm font-semibold text-slate-700 mb-1">
                    Background (optional)
                  </span>
                  <textarea
                    value={draft.background}
                    onChange={(e) => update("background", e.target.value)}
                    rows={3}
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="block text-sm font-semibold text-slate-700 mb-1">
                    Dedication (optional)
                  </span>
                  <textarea
                    value={draft.dedication}
                    onChange={(e) => update("dedication", e.target.value)}
                    rows={2}
                    className={inputClass}
                  />
                </label>
              </div>
            ) : (
              <>
                {saved.background && (
                  <>
                    <h2 className="text-xl font-bold text-slate-900">
                      Background
                    </h2>
                    <p className="mt-3 text-slate-700 leading-8">
                      {saved.background}
                    </p>
                  </>
                )}
                {saved.dedication && (
                  <div className="mt-8">
                    <h2 className="text-xl font-bold text-slate-900">
                      Dedication
                    </h2>
                    <p className="mt-3 text-slate-700">{saved.dedication}</p>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}

      <section className="max-w-4xl mx-auto px-8 mt-16 pb-24">
        <article
          className={
            isPoem
              ? "bg-white rounded-3xl shadow-md p-12 text-slate-800"
              : "bg-white rounded-3xl shadow-md p-10"
          }
        >
          {editing ? (
            <div>
              <div className="mb-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode("write")}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                    viewMode === "write"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  Write (Markdown)
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("preview")}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                    viewMode === "preview"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  Preview
                </button>
                <span className="ml-auto text-xs text-slate-500">
                  Markdown supported
                </span>
              </div>
              {viewMode === "write" ? (
                <textarea
                  value={draft.content}
                  onChange={(e) => update("content", e.target.value)}
                  rows={22}
                  placeholder="Write your writing here in Markdown…"
                  className={`${inputClass} font-mono text-sm leading-7`}
                />
              ) : (
                <div
                  className={bodyClasses}
                  dangerouslySetInnerHTML={{ __html: renderedDraft.html }}
                />
              )}
            </div>
          ) : (
            <div
              className={bodyClasses}
              dangerouslySetInnerHTML={{ __html: saved.html }}
            />
          )}
        </article>
      </section>

      <section className="max-w-5xl mx-auto px-8 pb-24">
        <div className="flex justify-between gap-8">
          <div>
            {previous && (
              <>
                <p className="text-sm text-slate-500">Previous Writing</p>
                <Link
                  href={`/writings/${previous.slug}`}
                  className="mt-2 inline-block text-lg font-semibold text-slate-900 hover:text-yellow-600 transition"
                >
                  ← {previous.title}
                </Link>
              </>
            )}
          </div>
          <div className="text-right">
            {next && (
              <>
                <p className="text-sm text-slate-500">Next Writing</p>
                <Link
                  href={`/writings/${next.slug}`}
                  className="mt-2 inline-block text-lg font-semibold text-slate-900 hover:text-yellow-600 transition"
                >
                  {next.title} →
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="max-w-5xl mx-auto px-8 pb-24">
          <div className="bg-white rounded-3xl shadow-md p-10">
            <h2 className="text-2xl font-bold text-slate-900">
              You may also enjoy
            </h2>
            <div className="mt-8 space-y-8">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={`/writings/${item.slug}`}
                  className="block group"
                >
                  <h3 className="text-lg font-semibold text-slate-900 group-hover:text-yellow-600 transition">
                    {item.title}
                  </h3>
                  {item.summary && (
                    <p className="mt-2 text-slate-600">{item.summary}</p>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
