import "server-only";
import bcrypt from "bcryptjs";
import { getDb } from "./db";

type AdminDoc = { email: string; passwordHash: string; createdAt: Date; updatedAt: Date };

const normalize = (email: string) => email.trim().toLowerCase();

/**
 * Seed: the first time anyone logs in, the admin from ADMIN_EMAIL / ADMIN_PASSWORD is
 * stored (bcrypt-hashed) in the `admins` collection. There is no sign-up.
 * To change the password later: update .env and run `npm run seed:admin`.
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

// ---- Login rate limit (per server instance): 5 failures / 15 min per IP ----
const attempts = new Map<string, { count: number; until: number }>();
const WINDOW = 15 * 60 * 1000;

export function isLoginBlocked(ip: string): boolean {
  const a = attempts.get(ip);
  return !!a && a.count >= 5 && Date.now() < a.until;
}

export function recordLoginFailure(ip: string) {
  const a = attempts.get(ip);
  if (!a || Date.now() > a.until) attempts.set(ip, { count: 1, until: Date.now() + WINDOW });
  else a.count += 1;
}

export function clearLoginFailures(ip: string) {
  attempts.delete(ip);
}
