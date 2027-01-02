import sanitizeHtml from "sanitize-html";

import { htmlReadingTime, markdownToHtml } from "./markdown-import";

const COLOR_VALUE = [
  /^#[0-9a-fA-F]{3,8}$/,
  /^rgb\([\d.,\s%]+\)$/,
  /^rgba\([\d.,\s%]+\)$/,
  /^[a-zA-Z]+$/,
];

export function sanitizeWritingHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "br",
      "div",
      "span",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "mark",
      "a",
      "ul",
      "ol",
      "li",
      "blockquote",
      "pre",
      "code",
      "hr",
      "img",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
      "colgroup",
      "col",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "title", "width", "height"],
      table: ["style"],
      th: ["style", "colspan", "rowspan"],
      td: ["style", "colspan", "rowspan"],
      p: ["style"],
      div: ["style", "data-type", "class"],
      span: ["style"],
      mark: ["style"],
      h1: ["style"],
      h2: ["style"],
      h3: ["style"],
      h4: ["style"],
      h5: ["style"],
      h6: ["style"],
      li: ["style"],
      blockquote: ["style"],
    },
    allowedStyles: {
      "*": {
        color: COLOR_VALUE,
        "background-color": COLOR_VALUE,
        "font-size": [/^\d+(\.\d+)?(px|rem|em|%)$/],
        "font-family": [/^[a-zA-Z0-9 ,'"-]+$/],
        "text-align": [/^(left|center|right|justify)$/],
        "line-height": [/^\d+(\.\d+)?$/],
        "font-weight": [/^(normal|bold|[1-9]00)$/],
        "font-style": [/^(normal|italic)$/],
        "text-decoration": [/^(none|underline|line-through)$/],
        "margin-top": [/^\d+(\.\d+)?(px|rem|em|%)$/],
        "margin-bottom": [/^\d+(\.\d+)?(px|rem|em|%)$/],
        "margin-left": [/^\d+(\.\d+)?(px|rem|em|%)$/],
      },
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesAppliedToAttributes: ["href", "src"],
  });
}

export function renderWritingContent(content: string) {
  const trimmed = (content || "").trim();
  const looksLikeHtml = /<\/?[a-z][\s\S]*>/i.test(trimmed);
  const html = sanitizeWritingHtml(
    looksLikeHtml ? trimmed : markdownToHtml(trimmed)
  );

  return {
    htmlContent: html,
    readingTime: htmlReadingTime(html),
  };
}
