import { NextRequest, NextResponse } from "next/server";
import { clearLoginFailures, isLoginBlocked, recordLoginFailure, verifyCredentials } from "@/lib/auth";
import { createSession } from "@/lib/session";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (isLoginBlocked(ip)) {
    return NextResponse.json({ error: "Too many attempts — try again in 15 minutes." }, { status: 429 });
  }
  let email = "";
  let password = "";
  try {
    const body = await req.json();
    email = String(body.email ?? "").slice(0, 200);
    password = String(body.password ?? "").slice(0, 200);
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  try {
    if (!(await verifyCredentials(email, password))) {
      recordLoginFailure(ip);
      return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
    }
  } catch (err) {
    console.error("[login]", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 503 });
  }
  clearLoginFailures(ip);
  await createSession(email.trim().toLowerCase());
  return NextResponse.json({ ok: true });
}
