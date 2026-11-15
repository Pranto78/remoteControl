import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getPortfolioUrl } from "@/lib/env";

// Test chat: sends the question to the portfolio's real /api/chat, so it answers
// with exactly the knowledge visitors get (including your saved AI context).
export async function POST(req: NextRequest) {
  if (!(await getSession())) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const base = getPortfolioUrl();
  if (!base) return NextResponse.json({ reply: "PORTFOLIO_URL is not set." });
  try {
    const body = await req.json();
    const res = await fetch(`${base}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: body.mode === "project" ? "project" : "general",
        projectId: typeof body.projectId === "string" ? body.projectId : undefined,
        history: Array.isArray(body.history) ? body.history.slice(-10) : [],
        message: String(body.message ?? "").slice(0, 2000),
      }),
      cache: "no-store",
    });
    const data = await res.json();
    return NextResponse.json({ reply: data.reply ?? data.error ?? "No reply" });
  } catch {
    return NextResponse.json({ reply: `Portfolio not reachable at ${base}.` });
  }
}
