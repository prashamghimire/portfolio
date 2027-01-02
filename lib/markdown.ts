import fs from "fs";
import path from "path";

export { renderMarkdown } from "./markdown-render";

export async function getMarkdownContent(filePath: string) {
  const fullPath = path.join(process.cwd(), "content", filePath);
  const file = fs.readFileSync(fullPath, "utf8");
  const { renderMarkdown } = await import("./markdown-render");
  return renderMarkdown(file);
}
