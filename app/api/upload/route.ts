import { NextRequest, NextResponse } from "next/server";
import { Binary } from "mongodb";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

const MAX_BYTES = 4 * 1024 * 1024; // Vercel request bodies are capped at ~4.5 MB

// Detect the real type from the file's first bytes — never trust the browser's label.
// SVG is deliberately not allowed (it can carry scripts).
function sniff(buf: Buffer): string | null {
  const hex = buf.subarray(0, 12).toString("hex");
  if (hex.startsWith("89504e470d0a1a0a")) return "image/png";
  if (hex.startsWith("ffd8ff")) return "image/jpeg";
  if (hex.startsWith("47494638")) return "image/gif";
  if (hex.startsWith("52494646") && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (hex.startsWith("00000100")) return "image/x-icon";
  if (buf.subarray(4, 12).toString("ascii").startsWith("ftypavif")) return "image/avif";
  return null;
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  let file: File | null = null;
  try {
    const form = await req.formData();
    const f = form.get("file");
    file = f instanceof File ? f : null;
  } catch {
    return NextResponse.json({ error: "Upload failed — file too large?" }, { status: 400 });
  }
  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Max 4 MB per image" }, { status: 400 });

  const buf = Buffer.from(await file.arrayBuffer());
  const contentType = sniff(buf);
  if (!contentType) {
    return NextResponse.json({ error: "Only PNG, JPG, WebP, GIF, AVIF or ICO images" }, { status: 400 });
  }

  try {
    const { insertedId } = await (await getDb()).collection("media").insertOne({
      filename: file.name.slice(0, 200),
      contentType,
      size: buf.length,
      data: new Binary(buf),
      uploadedBy: session.email,
      createdAt: new Date(),
    });
    // Relative URL: the portfolio and remoteControl both serve /api/media/<id> from the same DB.
    return NextResponse.json({ url: `/api/media/${insertedId.toHexString()}` });
  } catch (err) {
    console.error("[upload]", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 503 });
  }
}
