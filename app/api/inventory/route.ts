import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { createInventoryItem, listInventory } from "@/lib/inventory";
import { parseInventoryInput } from "@/lib/inventory-rules";

const unauthorized = () => NextResponse.json({ error: "Not logged in" }, { status: 401 });

export async function GET() {
  if (!(await getSession())) return unauthorized();
  try {
    return NextResponse.json({ items: await listInventory() }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[inventory] list", err);
    return NextResponse.json({ error: "Could not load the inventory. Is the database reachable?" }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = parseInventoryInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    return NextResponse.json(await createInventoryItem(parsed.value, session.email), { status: 201 });
  } catch (err) {
    console.error("[inventory] create", err);
    const msg = err instanceof Error && err.message.startsWith("Inventory is full") ? err.message : "Could not save the item.";
    return NextResponse.json({ error: msg }, { status: 503 });
  }
}
