import { remark } from "remark";
import html from "remark-html";

function stripFrontmatter(markdown: string) {
  return markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
}

function calculateReadingTime(content: string) {
  const words = content
    .replace(/[#>*`\-\n]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return Math.max(1, Math.ceil(words / 200));
}

export async function renderMarkdown(markdown: string) {
  const content = stripFrontmatter(markdown);
  const processed = await remark().use(html).process(content);
  const htmlContent = processed.toString();

  return {
    htmlContent,
    readingTime: calculateReadingTime(content),
  };
}
