import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  deleteSection,
  isSectionKey,
  readSection,
  revalidatePortfolio,
  writeSection,
} from "@/lib/content/store";

type Ctx = { params: Promise<{ section: string }> };

async function guard(ctx: Ctx) {
  const session = await getSession();
  if (!session) return { error: NextResponse.json({ error: "Not logged in" }, { status: 401 }) };
  const { section } = await ctx.params;
  if (!isSectionKey(section)) return { error: NextResponse.json({ error: "Unknown section" }, { status: 404 }) };
  return { section, session };
}

const fail = (err: unknown, status = 500) =>
  NextResponse.json({ error: err instanceof Error ? err.message : "Something went wrong" }, { status });

export async function GET(_req: NextRequest, ctx: Ctx) {
  const g = await guard(ctx);
  if ("error" in g) return g.error;
  try {
    return NextResponse.json(await readSection(g.section), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return fail(err, 503);
  }
}

/** Save → store in MongoDB → refresh the portfolio. */
export async function PUT(req: NextRequest, ctx: Ctx) {
  const g = await guard(ctx);
  if ("error" in g) return g.error;
  let body: unknown;
  try {
    body = (await req.json())?.data;
  } catch {
    return fail(new Error("Invalid JSON"), 400);
  }
  try {
    const saved = await writeSection(g.section, body, g.session.email);
    const live = await revalidatePortfolio();
    return NextResponse.json({ ...saved, revalidated: live.ok, revalidateError: live.error });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    const isValidation = /must|need|Expected|use an|unknown|too large/i.test(msg);
    return fail(err, isValidation ? 400 : 503);
  }
}

/** Reset → delete the override so the portfolio falls back to its hardcoded data. */
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const g = await guard(ctx);
  if ("error" in g) return g.error;
  try {
    await deleteSection(g.section);
    const live = await revalidatePortfolio();
    return NextResponse.json({ ok: true, revalidated: live.ok, revalidateError: live.error });
  } catch (err) {
    return fail(err, 503);
  }
}
