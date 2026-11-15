// Creates or resets the single admin login from ADMIN_EMAIL / ADMIN_PASSWORD.
// Usage: npm run seed:admin   (reads .env; uses the same database rules as the app)
import { MongoClient } from "mongodb";
import bcrypt from "bcryptjs";

const { MONGODB_URI, MONGODB_DB, ADMIN_EMAIL, ADMIN_PASSWORD, VERCEL_ENV, LIVE, LOCAL } = process.env;
const flag = (v) => (v?.trim().toLowerCase() === "true" ? true : v?.trim().toLowerCase() === "false" ? false : undefined);
const isLive =
  flag(LIVE) === true && flag(LOCAL) !== true ? true
  : flag(LOCAL) === true && flag(LIVE) !== true ? false
  : VERCEL_ENV === "production";
if (!MONGODB_URI || /<db_(username|password)>/.test(MONGODB_URI)) {
  console.error("Set MONGODB_URI in .env first.");
  process.exit(1);
}
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 10) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters) in .env first.");
  process.exit(1);
}
const dbName = MONGODB_DB || (isLive ? "portfolio" : "portfolio_dev");
const client = new MongoClient(MONGODB_URI);
try {
  await client.connect();
  const admins = client.db(dbName).collection("admins");
  await admins.createIndex({ email: 1 }, { unique: true });
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const now = new Date();
  // Single-admin app: replace whoever was there.
  await admins.deleteMany({ email: { $ne: email } });
  await admins.updateOne(
    { email },
    { $set: { passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12), updatedAt: now }, $setOnInsert: { createdAt: now } },
    { upsert: true }
  );
  console.log(`Admin ${email} saved to database "${dbName}".`);
} finally {
  await client.close();
}
