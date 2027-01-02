import { NextResponse } from "next/server";

import { requireCmsAuth } from "@/lib/cms/api";
import { readJsonFile, writeJsonFile } from "@/lib/cms/storage";
import { WRITINGS_PATH, type Writing } from "@/lib/cms/types";
import { sanitizeWritingHtml } from "@/lib/writing-html";

export const runtime = "nodejs";

const EDITABLE_FIELDS = [
  "title",
  "summary",
  "content",
  "background",
  "dedication",
] as const;

type EditableField = (typeof EDITABLE_FIELDS)[number];

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const unauthorized = await requireCmsAuth();
  if (unauthorized) return unauthorized;

  const { slug } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Expected an object of fields to update." },
      { status: 400 }
    );
  }

  const updates: Partial<Record<EditableField, string>> = {};
  for (const field of EDITABLE_FIELDS) {
    const value = (body as Record<string, unknown>)[field];
    if (value !== undefined) {
      if (typeof value !== "string") {
        return NextResponse.json(
          { error: `Field "${field}" must be a string.` },
          { status: 400 }
        );
      }
      updates[field] = value;
    }
  }

  if (!Object.keys(updates).length) {
    return NextResponse.json(
      { error: "No editable fields provided." },
      { status: 400 }
    );
  }

  const writings = await readJsonFile<Writing[]>(WRITINGS_PATH);
  const index = writings.findIndex((item) => item.slug === slug);
  if (index === -1) {
    return NextResponse.json({ error: "Writing not found." }, { status: 404 });
  }

  if (updates.content !== undefined) {
    updates.content = sanitizeWritingHtml(updates.content);
  }

  writings[index] = { ...writings[index], ...updates };

  try {
    await writeJsonFile(
      WRITINGS_PATH,
      writings,
      `CMS: edit "${writings[index].title || slug}"`
    );
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || "Save failed." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, writing: writings[index] });
}
