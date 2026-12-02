import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { deleteInventoryItem, toObjectId, updateInventoryItem } from "@/lib/inventory";
import { parseInventoryInput } from "@/lib/inventory-rules";

type Ctx = { params: Promise<{ id: string }> };

async function guard(ctx: Ctx) {
  const session = await getSession();
  if (!session) return { error: NextResponse.json({ error: "Not logged in" }, { status: 401 }) };
  const id = toObjectId((await ctx.params).id);
  if (!id) return { error: NextResponse.json({ error: "Item not found" }, { status: 404 }) };
  return { id, session };
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  const g = await guard(ctx);
  if ("error" in g) return g.error;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = parseInventoryInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    const item = await updateInventoryItem(g.id, parsed.value, g.session.email);
    if (!item) return NextResponse.json({ error: "Item not found (it may have been deleted)." }, { status: 404 });
    return NextResponse.json(item);
  } catch (err) {
    console.error("[inventory] update", err);
    return NextResponse.json({ error: "Could not save the item." }, { status: 503 });
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const g = await guard(ctx);
  if ("error" in g) return g.error;
  try {
    if (!(await deleteInventoryItem(g.id))) return NextResponse.json({ error: "Item not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[inventory] delete", err);
    return NextResponse.json({ error: "Could not delete the item." }, { status: 503 });
  }
}
