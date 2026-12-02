import "server-only";
import { MongoClient, type Db } from "mongodb";
import { getDbName, isDbConfigured } from "./env";
import dns from "dns"; // ← add
dns.setServers(["8.8.8.8", "1.1.1.1"]); // ← add

const g = globalThis as unknown as { _rcMongo?: Promise<MongoClient> };

export async function getDb(): Promise<Db> {
  if (!isDbConfigured()) {
    throw new Error(
      "MONGODB_URI is not configured — replace <db_username>/<db_password> in .env",
    );
  }
  if (!g._rcMongo) {
    const client = new MongoClient(process.env.MONGODB_URI!, {
      serverSelectionTimeoutMS: 6000,
      maxPoolSize: 5,
    });
    g._rcMongo = client.connect().catch((err) => {
      g._rcMongo = undefined;
      throw err;
    });
  }
  return (await g._rcMongo).db(getDbName());
}
