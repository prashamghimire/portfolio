import { notFound } from "next/navigation";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

import { writings } from "@/data/writings";
import { isAuthenticated } from "@/lib/cms/auth";
import { getLiveWritings } from "@/lib/cms/live";
import { renderMarkdown } from "@/lib/markdown";

import WritingContent from "./WritingContent";

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
  searchParams: Promise<{
    edit?: string;
  }>;
}

export default async function WritingPage({
  params,
  searchParams,
}: PageProps) {
  const { slug } = await params;
  const { edit } = await searchParams;

  const canEdit = await isAuthenticated();

  let source = writings;
  if (canEdit) {
    try {
      source = await getLiveWritings();
    } catch {
      // Fall back to the build-time data if GitHub is temporarily unavailable.
    }
  }

  const writing = source.find((item) => item.slug === slug);

  if (!writing) {
    notFound();
  }

  const sortedWritings = [...source].sort(
    (a, b) =>
      new Date(a.published).getTime() -
      new Date(b.published).getTime()
  );

  const currentIndex = sortedWritings.findIndex(
    (item) => item.slug === slug
  );

  const previousWriting =
    currentIndex > 0 ? sortedWritings[currentIndex - 1] : null;

  const nextWriting =
    currentIndex < sortedWritings.length - 1
      ? sortedWritings[currentIndex + 1]
      : null;

  const relatedWritings = source
    .filter(
      (item) =>
        item.slug !== writing.slug &&
        item.topics.some((topic) => writing.topics.includes(topic))
    )
    .slice(0, 3);

  const { htmlContent, readingTime } = await renderMarkdown(
    writing.content
  );

  return (
    <>
      <Navbar />

      <main className="bg-stone-100 min-h-screen">
        <WritingContent
          key={writing.slug}
          writing={{
            id: writing.id,
            slug: writing.slug,
            title: writing.title,
            summary: writing.summary,
            content: writing.content,
            background: writing.background,
            dedication: writing.dedication,
            category: writing.category,
            published: writing.published,
            language: writing.language,
            cover: writing.cover,
            topics: writing.topics,
          }}
          canEdit={canEdit}
          initialEditing={edit === "1"}
          initialHtml={htmlContent}
          initialReadingTime={readingTime}
          previous={
            previousWriting
              ? { slug: previousWriting.slug, title: previousWriting.title }
              : null
          }
          next={
            nextWriting
              ? { slug: nextWriting.slug, title: nextWriting.title }
              : null
          }
          related={relatedWritings.map((item) => ({
            slug: item.slug,
            title: item.title,
            summary: item.summary,
          }))}
        />
      </main>

      <Footer />
    </>
  );
}
