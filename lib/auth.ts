import "server-only";
import bcrypt from "bcryptjs";
import { getDb } from "./db";
import { blockedFor, clearFailures, recordFailure, type LimitKey } from "./rate-limit";

type AdminDoc = { email: string; name?: string; passwordHash: string; createdAt: Date; updatedAt: Date };

const normalize = (email: string) => email.trim().toLowerCase();

/**
 * Seed: the first time anyone logs in, the admin from ADMIN_EMAIL / ADMIN_PASSWORD is
 * stored (bcrypt-hashed) in the `admins` collection. There is no sign-up.
 * Name and password can be changed in the panel (avatar menu → Profile / Change password).
 * `npm run seed:admin` resets the password back to the one in .env.
 */
async function ensureSeedAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;
  if (password.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters");
  const admins = (await getDb()).collection<AdminDoc>("admins");
  await admins.createIndex({ email: 1 }, { unique: true });
  if ((await admins.countDocuments({}, { limit: 1 })) > 0) return;
  const now = new Date();
  await admins.insertOne({
    email: normalize(email),
    passwordHash: await bcrypt.hash(password, 12),
    createdAt: now,
    updatedAt: now,
  });
}

export async function verifyCredentials(email: string, password: string): Promise<boolean> {
  await ensureSeedAdmin();
  const admin = await (await getDb())
    .collection<AdminDoc>("admins")
    .findOne({ email: normalize(email) });
  // Compare against a dummy hash when the email is unknown so timing doesn't reveal it.
  const hash = admin?.passwordHash ?? "$2b$12$/paDekLxDJej2mm3skSbsOTFXYLzKL.bKxkc1IqKs14NmdKZr5j9W";
  const ok = await bcrypt.compare(password, hash);
  return ok && !!admin;
}

// ---- Login rate limit (MongoDB-backed, see lib/rate-limit.ts) ----
// Per account: stops password guessing even when the attacker rotates or fakes IPs.
// Per IP: stops one client spraying many accounts. Both use a 15-minute window.
const ACCOUNT_LIMIT = 5;
const IP_LIMIT = 20;

export function loginLimitKeys(email: string, ip: string): LimitKey[] {
  return [
    { key: `login:account:${normalize(email)}`, limit: ACCOUNT_LIMIT },
    { key: `login:ip:${ip}`, limit: IP_LIMIT },
  ];
}

// ---- Profile (avatar menu → Profile / Change password) ----
export const MIN_PASSWORD = 10;

export async function getAdminProfile(email: string): Promise<{ email: string; name: string }> {
  const admin = await (await getDb()).collection<AdminDoc>("admins").findOne({ email: normalize(email) });
  return { email: normalize(email), name: admin?.name ?? "" };
}

export async function updateAdminName(email: string, name: string) {
  await (await getDb())
    .collection<AdminDoc>("admins")
    .updateOne({ email: normalize(email) }, { $set: { name, updatedAt: new Date() } });
}

/** Returns an error message, or null on success. Wrong current passwords are rate-limited (5 per 15 min). */
export async function changeAdminPassword(email: string, current: string, next: string): Promise<string | null> {
  const keys: LimitKey[] = [{ key: `password-change:account:${normalize(email)}`, limit: ACCOUNT_LIMIT }];
  if (await blockedFor(keys)) return "Too many wrong attempts — try again in 15 minutes.";
  if (next.length < MIN_PASSWORD) return `New password must be at least ${MIN_PASSWORD} characters.`;
  if (next === current) return "New password must be different from the current one.";
  const admins = (await getDb()).collection<AdminDoc>("admins");
  const admin = await admins.findOne({ email: normalize(email) });
  if (!admin || !(await bcrypt.compare(current, admin.passwordHash))) {
    await recordFailure(keys);
    return "Current password is wrong.";
  }
  await clearFailures(keys);
  await admins.updateOne(
    { email: admin.email },
    { $set: { passwordHash: await bcrypt.hash(next, 12), updatedAt: new Date() } }
  );
  return null;
}
