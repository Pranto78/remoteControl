import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { NAV } from "@/lib/nav";
import { getDb } from "@/lib/db";
import { getControlSecret, getPortfolioUrl, isDbConfigured } from "@/lib/env";
import { getDefaults, sectionStatus } from "@/lib/content/store";

const SECTION_OF: Record<string, string> = {
  "/branding": "branding", "/theme": "theme", "/profile": "profile", "/text": "text", "/skills": "skills",
  "/projects": "projects", "/personal": "personal", "/education": "education", "/ai": "ai",
};

async function ok(fn: () => Promise<unknown>): Promise<boolean> {
  try {
    await fn();
    return true;
  } catch {
    return false;
  }
}

export default async function Dashboard() {
  const dbOk = isDbConfigured() && (await ok(async () => (await getDb()).command({ ping: 1 })));
  const portfolioOk = await ok(() => getDefaults());

  // Only shown when something is wrong — a healthy dashboard stays clean.
  const problems: string[] = [];
  if (!dbOk) problems.push("Can't reach the database. Check MONGODB_URI in .env.");
  if (!getControlSecret()) problems.push("CONTROL_SECRET is missing in .env.");
  else if (!portfolioOk) problems.push(`Can't reach the portfolio at ${getPortfolioUrl() ?? "PORTFOLIO_URL"}. Is it running?`);

  let updated: Record<string, Date> = {};
  if (dbOk) {
    try {
      updated = await sectionStatus();
    } catch {
      updated = {};
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-desc">Choose what you want to edit.</p>
        </div>
      </div>

      {problems.length > 0 && (
        <div className="status error" style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <AlertTriangle size={16} style={{ flex: "0 0 auto", marginTop: 2 }} />
          <div>
            {problems.map((p) => (
              <div key={p}>{p}</div>
            ))}
          </div>
        </div>
      )}

      <div className="stat-grid">
        {NAV.flatMap((g) => g.items)
          .filter((i) => i.href !== "/")
          .map(({ href, label, icon: Icon }) => {
            const at = updated[SECTION_OF[href]];
            return (
              <Link key={href} href={href} className="tile">
                <span className="tile-title"><Icon size={16} /> {label}</span>
                <span className="tile-meta">
                  {at ? `Last edited ${new Date(at).toLocaleDateString()}` : "Not edited yet"}
                </span>
              </Link>
            );
          })}
      </div>
    </>
  );
}
