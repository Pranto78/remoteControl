import { NextRequest, NextResponse } from "next/server";
import { getAdminProfile, updateAdminName } from "@/lib/auth";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  try {
    return NextResponse.json(await getAdminProfile(session.email));
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 503 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  let name = "";
  try {
    const body = await req.json();
    name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (name.length > 60) return NextResponse.json({ error: "Name: 60 characters max." }, { status: 400 });
  try {
    await updateAdminName(session.email, name);
    return NextResponse.json({ ok: true, name });
  } catch (err) {
    console.error("[account]", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 503 });
  }
}
