import { NextRequest, NextResponse } from "next/server";
import { loginLimitKeys, verifyCredentials } from "@/lib/auth";
import { blockedFor, clearFailures, clientIp, recordFailure } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";

// Public endpoint: every response is deliberately generic. Real errors (database,
// configuration) go to the server log only — never to the browser.
const UNAVAILABLE = "Sign-in is temporarily unavailable. Please try again in a moment.";
const json = (body: object, status: number, headers?: HeadersInit) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function POST(req: NextRequest) {
  let email = "";
  let password = "";
  try {
    const body = await req.json();
    email = typeof body?.email === "string" ? body.email.slice(0, 200) : "";
    password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  } catch {
    return json({ error: "Bad request" }, 400);
  }
  if (!email.trim() || !password) return json({ error: "Enter your email and password." }, 400);

  const keys = loginLimitKeys(email, clientIp(req.headers));
  try {
    const wait = await blockedFor(keys);
    if (wait > 0) {
      const minutes = Math.max(1, Math.ceil(wait / 60_000));
      return json(
        { error: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` },
        429,
        { "Retry-After": String(Math.ceil(wait / 1000)) }
      );
    }

    if (!(await verifyCredentials(email, password))) {
      await recordFailure(keys);
      console.warn("[login] failed attempt");
      return json({ error: "Wrong email or password." }, 401);
    }

    await clearFailures(keys);
    await createSession(email.trim().toLowerCase());
    return json({ ok: true }, 200);
  } catch (err) {
    console.error("[login] unavailable:", err);
    return json({ error: UNAVAILABLE }, 503);
  }
}
