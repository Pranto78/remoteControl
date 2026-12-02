import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getPanelSettings, savePanelSettings } from "@/lib/panel";
import { parsePanel } from "@/lib/panel-css";

// Admin-panel appearance (name, logo, colors).
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  return NextResponse.json(await getPanelSettings());
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const parsed = parsePanel(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    await savePanelSettings(parsed.value, session.email);
    return NextResponse.json(parsed.value);
  } catch (err) {
    console.error("[panel]", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 503 });
  }
}
