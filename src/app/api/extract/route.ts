import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File) || file.type !== "application/pdf") return NextResponse.json({ error: "Please upload a PDF file." }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "PDF must be smaller than 5 MB." }, { status: 400 });
  try {
    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
    const { text } = await extractText(pdf, { mergePages: true });
    const clean = text.replace(/[ \t]+\n/g, "\n").trim();
    if (!clean) return NextResponse.json({ error: "No readable text found. This looks like a scanned PDF; paste the text instead." }, { status: 422 });
    return NextResponse.json({ text: clean });
  } catch (error) {
    console.error("PDF extraction failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Could not read this PDF. Try a text-based PDF." }, { status: 422 });
  }
}
