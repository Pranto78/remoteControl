import Link from "next/link";
import { AlertTriangle, ArrowUpRight, LayoutGrid, Sparkles, FileClock, History } from "lucide-react";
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

  // Display-only summary of the same data the tiles use.
  // Portfolio sections only (skips the dashboard itself and Others → Inventory).
  const groups = NAV.map((g) => ({ ...g, items: g.items.filter((i) => SECTION_OF[i.href]) })).filter((g) => g.items.length);
  const sections = groups.flatMap((g) => g.items);
  const edited = sections.filter((s) => updated[SECTION_OF[s.href]]).length;
  const times = sections.map((s) => updated[SECTION_OF[s.href]]).filter(Boolean).map((d) => new Date(d).getTime());
  const lastEdit = times.length ? new Date(Math.max(...times)).toLocaleDateString() : "—";
  const pct = sections.length ? Math.round((edited / sections.length) * 100) : 0;

  const kpis = [
    { label: "Sections", value: String(sections.length), note: "Editable areas of the portfolio", icon: LayoutGrid },
    { label: "Customized", value: dbOk ? String(edited) : "—", note: dbOk ? `${pct}% edited from the original` : "Database offline", icon: Sparkles, bar: dbOk ? pct : 0 },
    { label: "Using original", value: dbOk ? String(sections.length - edited) : "—", note: "Still on the hardcoded content", icon: FileClock },
    { label: "Last edit", value: dbOk ? lastEdit : "—", note: "Most recent save on any section", icon: History },
  ];

  let n = 0;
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

      <section className="kpis">
        {kpis.map(({ label, value, note, icon: Icon, bar }, i) => (
          <article key={label} className="kpi" style={{ "--i": i } as React.CSSProperties}>
            <div className="kpi-top">
              <h2>{label}</h2>
              <span className="kpi-icon"><Icon size={17} /></span>
            </div>
            <div className="kpi-v">{value}</div>
            <div className="kpi-d">{note}</div>
            {bar !== undefined && (
              <div className="meter" aria-hidden><i style={{ width: `${bar}%` }} /></div>
            )}
          </article>
        ))}
      </section>

      {groups.map((g) => (
        <section key={g.group} className="tile-group">
          <h3 className="group-title">{g.group}</h3>
          <div className="stat-grid">
            {g.items.map(({ href, label, icon: Icon }) => {
              const at = updated[SECTION_OF[href]];
              return (
                <Link key={href} href={href} className="tile" style={{ "--i": n++ } as React.CSSProperties}>
                  <span className="tile-icon"><Icon size={19} /></span>
                  <span className="tile-body">
                    <span className="tile-title">{label}</span>
                    <span className="tile-meta">
                      <span className={`tile-dot ${at ? "on" : ""}`} />
                      {at ? `Last edited ${new Date(at).toLocaleDateString()}` : "Not edited yet"}
                    </span>
                  </span>
                  <ArrowUpRight className="tile-arrow" size={18} />
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
