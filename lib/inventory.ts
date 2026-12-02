import "server-only";
import { ObjectId } from "mongodb";
import { getDb } from "./db";
import { INVENTORY_LIMITS, type InventoryInput, type InventoryItem } from "./inventory-rules";

type InventoryDoc = InventoryInput & { _id: ObjectId; createdAt: Date; updatedAt: Date; updatedBy: string };

const collection = async () => (await getDb()).collection<InventoryDoc>("inventory");

const toItem = (d: InventoryDoc): InventoryItem => ({
  id: d._id.toHexString(),
  title: d.title,
  type: d.type,
  genre: d.genre ?? "",
  location: d.location ?? "",
  tags: d.tags ?? [],
  url: d.url ?? "",
  logoUrl: d.logoUrl ?? "",
  createdAt: d.createdAt.toISOString(),
  updatedAt: d.updatedAt.toISOString(),
});

/** Null for anything that isn't a 24-hex Mongo id (never throws on user input). */
export function toObjectId(id: string): ObjectId | null {
  return /^[a-f0-9]{24}$/i.test(id) ? new ObjectId(id) : null;
}

export async function listInventory(): Promise<InventoryItem[]> {
  const docs = await (await collection()).find().sort({ updatedAt: -1 }).limit(INVENTORY_LIMITS.items).toArray();
  return docs.map(toItem);
}

export async function createInventoryItem(value: InventoryInput, by: string): Promise<InventoryItem> {
  const col = await collection();
  if ((await col.countDocuments({}, { limit: INVENTORY_LIMITS.items })) >= INVENTORY_LIMITS.items) {
    throw new Error(`Inventory is full (${INVENTORY_LIMITS.items} items max).`);
  }
  const now = new Date();
  const doc: InventoryDoc = { _id: new ObjectId(), ...value, createdAt: now, updatedAt: now, updatedBy: by };
  await col.insertOne(doc);
  return toItem(doc);
}

/** Returns null when the item doesn't exist. */
export async function updateInventoryItem(id: ObjectId, value: InventoryInput, by: string): Promise<InventoryItem | null> {
  const doc = await (await collection()).findOneAndUpdate(
    { _id: id },
    { $set: { ...value, updatedAt: new Date(), updatedBy: by } },
    { returnDocument: "after" }
  );
  return doc ? toItem(doc) : null;
}

/** Returns false when the item doesn't exist. */
export async function deleteInventoryItem(id: ObjectId): Promise<boolean> {
  return (await (await collection()).deleteOne({ _id: id })).deletedCount === 1;
}
