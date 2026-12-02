import { NextRequest, NextResponse } from "next/server";
import { changeAdminPassword } from "@/lib/auth";
import { getSession } from "@/lib/session";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  let current = "";
  let next = "";
  try {
    const body = await req.json();
    current = String(body.current ?? "").slice(0, 200);
    next = String(body.next ?? "").slice(0, 200);
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  try {
    const error = await changeAdminPassword(session.email, current, next);
    if (error) return NextResponse.json({ error }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[password]", err); // details stay in the server log
    return NextResponse.json({ error: "Could not change the password right now. Please try again." }, { status: 503 });
  }
}
