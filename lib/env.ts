import "server-only";

const flag = (name: string) => {
  const v = process.env[name]?.trim().toLowerCase();
  return v === "true" ? true : v === "false" ? false : undefined;
};

/**
 * Switch in .env:  LOCAL=true / LIVE=false  → local,  LOCAL=false / LIVE=true → live.
 * If the flags are missing or contradict each other, Vercel production = live, everything else = local.
 */
export function getEnvName(): "live" | "local" {
  const live = flag("LIVE");
  const local = flag("LOCAL");
  if (live === true && local !== true) return "live";
  if (local === true && live !== true) return "local";
  return process.env.VERCEL_ENV === "production" ? "live" : "local";
}

/** Same rule as the portfolio: live → "portfolio", local → "portfolio_dev". */
export function getDbName(): string {
  if (process.env.MONGODB_DB) return process.env.MONGODB_DB;
  return getEnvName() === "live" ? "portfolio" : "portfolio_dev";
}

export function isDbConfigured(): boolean {
  const uri = process.env.MONGODB_URI;
  return !!uri && !/<db_(username|password)>/.test(uri);
}

const cleanUrl = (u: string) => {
  const s = u.trim().replace(/\/+$/, "");
  return /^https?:\/\//.test(s) ? s : `https://${s}`;
};

/** Portfolio this admin controls: LIVE_URL when live, LOCAL_URL (default http://localhost:3000) when local. */
export function getPortfolioUrl(): string | null {
  if (getEnvName() === "live") {
    const live = process.env.LIVE_URL?.trim();
    return live ? cleanUrl(live) : null;
  }
  const local = process.env.LOCAL_URL?.trim();
  return local ? cleanUrl(local) : "http://localhost:3000";
}

export function getControlSecret(): string | null {
  const s = process.env.CONTROL_SECRET;
  return s && s.length >= 16 ? s : null;
}

export function getSessionSecret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters)");
  return new TextEncoder().encode(s);
}
