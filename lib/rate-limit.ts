import "server-only";
import { createHash } from "crypto";
import { getDb } from "./db";

// =========================================================================
// Failed-attempt limiter stored in MongoDB (`rate_limits`), so it holds across
// serverless instances and restarts — an in-memory Map resets per instance.
//
// - Keys are SHA-256 hashed: no raw IPs or emails are stored.
// - Each key counts failures in a fixed window; at `limit` it is blocked until
//   the window ends. A TTL index deletes expired entries automatically.
// - Updates are single atomic pipeline upserts (no read-then-write races).
// =========================================================================

export type LimitKey = { key: string; limit: number };
type Doc = { _id: string; count: number; until: Date };

export const LIMIT_WINDOW_MS = 15 * 60 * 1000;

const hash = (key: string) => createHash("sha256").update(key).digest("hex");

let indexReady: Promise<unknown> | null = null;
async function collection() {
  const col = (await getDb()).collection<Doc>("rate_limits");
  indexReady ??= col.createIndex({ until: 1 }, { expireAfterSeconds: 0 }).catch((err) => {
    indexReady = null; // retry next time
    throw err;
  });
  await indexReady;
  return col;
}

/** Milliseconds until unblocked for the first blocked key, or 0 when none is blocked. */
export async function blockedFor(keys: LimitKey[]): Promise<number> {
  const now = Date.now();
  const docs = await (await collection())
    .find({ _id: { $in: keys.map((k) => hash(k.key)) }, until: { $gt: new Date(now) } })
    .toArray();
  let wait = 0;
  for (const k of keys) {
    const d = docs.find((x) => x._id === hash(k.key));
    if (d && d.count >= k.limit) wait = Math.max(wait, d.until.getTime() - now);
  }
  return wait;
}

/** Count one failure for every key (starts a new window when the old one has ended). */
export async function recordFailure(keys: LimitKey[]): Promise<void> {
  const now = new Date();
  const end = new Date(now.getTime() + LIMIT_WINDOW_MS);
  const active = { $gt: ["$until", now] }; // false when the doc is new (until missing) or expired
  const col = await collection();
  await Promise.all(
    keys.map((k) =>
      col.updateOne(
        { _id: hash(k.key) },
        [{ $set: { count: { $cond: [active, { $add: ["$count", 1] }, 1] }, until: { $cond: [active, "$until", end] } } }],
        { upsert: true }
      )
    )
  );
}

/** Forget failures after a success. */
export async function clearFailures(keys: LimitKey[]): Promise<void> {
  await (await collection()).deleteMany({ _id: { $in: keys.map((k) => hash(k.key)) } });
}

/**
 * Client IP for rate limiting. Prefers headers set by the hosting proxy (Vercel sets
 * x-real-ip / x-vercel-forwarded-for). For x-forwarded-for, the LAST entry is the one
 * added by the nearest proxy; the first entry is whatever the client chose to send.
 * Spoofable without a trusted proxy — which is why login is also limited per account.
 */
export function clientIp(headers: Headers): string {
  const direct = headers.get("x-real-ip") || headers.get("x-vercel-forwarded-for");
  if (direct) return direct.split(",")[0].trim();
  const chain = headers.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return chain?.length ? chain[chain.length - 1] : "unknown";
}
