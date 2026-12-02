import { NextResponse } from "next/server";
import { ObjectId, type Binary } from "mongodb";
import { getDb } from "@/lib/db";
import { getPanelSettings } from "@/lib/panel";
import { MEDIA_LOGO } from "@/lib/panel-css";

type MediaDoc = { _id: ObjectId; contentType: string; data: Binary };

// Public (the login page needs it). Serves ONLY the logo currently set in Panel appearance —
// it never opens other media. `?v=<id>` busts caches when the logo changes.
export async function GET(req: Request) {
  const m = MEDIA_LOGO.exec((await getPanelSettings()).logoUrl);
  if (!m) return new NextResponse("Not found", { status: 404 });
  try {
    const doc = await (await getDb()).collection<MediaDoc>("media").findOne({ _id: new ObjectId(m[1]) });
    if (!doc) return new NextResponse("Not found", { status: 404 });
    const current = new URL(req.url).searchParams.get("v") === m[1];
    return new NextResponse(Buffer.from(doc.data.buffer), {
      headers: {
        "Content-Type": doc.contentType,
        "Cache-Control": current ? "public, max-age=31536000, immutable" : "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("[panel/logo]", err);
    return new NextResponse("Unavailable", { status: 503 });
  }
}
