import "server-only";
import { getDb } from "@/lib/db";
import { getControlSecret, getPortfolioUrl } from "@/lib/env";
import { mergeOver } from "./merge";
import type {
  AiContextItem,
  Content,
  EducationItem,
  PersonalProject,
  ProjectItem,
  SectionKey,
  SkillItem,
} from "./types";
import { SECTION_KEYS } from "./types";

type SectionDoc = { _id: SectionKey; data: unknown; updatedAt: Date; updatedBy?: string };

export const isSectionKey = (k: string): k is SectionKey => (SECTION_KEYS as string[]).includes(k);

// ---------------------------------------------------------------------------
// Defaults come from the portfolio itself (/api/control/defaults), so the
// hardcoded fallback data lives in ONE place: the portfolio repo.
// ---------------------------------------------------------------------------
let defaultsCache: { at: number; data: Content } | null = null;

export async function getDefaults(): Promise<Content> {
  if (defaultsCache && Date.now() - defaultsCache.at < 60_000) return defaultsCache.data;
  const base = getPortfolioUrl();
  const secret = getControlSecret();
  if (!base) throw new Error("PORTFOLIO_URL is not set");
  if (!secret) throw new Error("CONTROL_SECRET is not set (16+ characters, same as the portfolio)");
  let res: Response;
  try {
    res = await fetch(`${base}/api/control/defaults`, {
      headers: { "x-control-secret": secret },
      cache: "no-store",
    });
  } catch {
    throw new Error(`Portfolio is not reachable at ${base} — is it running?`);
  }
  if (res.status === 401) throw new Error("Portfolio rejected CONTROL_SECRET — it must match in both apps");
  if (!res.ok) throw new Error(`Portfolio returned ${res.status} for defaults`);
  const data = (await res.json()) as Content;
  defaultsCache = { at: Date.now(), data };
  return data;
}

// ---------------------------------------------------------------------------
// Normalization: only known keys are stored, arrays of items get every field.
// ---------------------------------------------------------------------------
const SKILL: SkillItem = { id: "", name: "", icon: "", iconUrl: "", mono: "", color: "#E8EAED", note: "", showInSkills: true };
const PROJECT: ProjectItem = { id: "", name: "", tag: "", blurb: "", highlights: [], stack: [], unique: "", stackDetails: "", state: "", auth: "", db: "", extra: "", role: "" };
const PERSONAL: PersonalProject = { id: "", name: "", desc: "", github: "", live: "" };
const EDUCATION: EducationItem = { id: "", title: "", institution: "", date: "", note: "", level: "other", showOnSite: true, result: "" };
const AI_CONTEXT: AiContextItem = { id: "", title: "", content: "", scope: "general", enabled: true };

const HEX = /^#[0-9a-fA-F]{6}$/;
const LEVELS = ["university", "certification", "college", "high-school", "elementary", "other"];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "item";

function items<T extends { id: string }>(raw: unknown, template: T, nameKey: keyof T): T[] {
  if (!Array.isArray(raw)) throw new Error("Expected a list");
  const seen = new Set<string>();
  return raw.map((r) => {
    const item = mergeOver(template, r);
    let id = slug(item.id || String(item[nameKey] ?? ""));
    while (seen.has(id)) id = `${id}-2`;
    seen.add(id);
    return { ...item, id };
  });
}

/** Image/link fields: empty, a local upload (/api/media/<id>) or an https URL. */
function safeUrl(v: string, label: string): string {
  const s = v.trim();
  if (!s || /^\/api\/media\/[a-f0-9]{24}$/.test(s) || /^https:\/\/[^\s"'<>]+$/.test(s)) return s;
  throw new Error(`${label}: use an uploaded image or an https:// link`);
}

function safeLink(v: string, label: string): string {
  const s = v.trim();
  if (!s || /^(https?:\/\/|mailto:|tel:)[^\s"'<>]+$/.test(s)) return s;
  throw new Error(`${label}: must start with https://`);
}

export function normalizeSection(key: SectionKey, raw: unknown, defaults: Content): unknown {
  switch (key) {
    case "skills":
      return items(raw, SKILL, "name").map((s) => {
        if (!s.name.trim()) throw new Error("Every skill needs a name");
        if (!HEX.test(s.color)) throw new Error(`${s.name}: color must be #RRGGBB`);
        return { ...s, iconUrl: safeUrl(s.iconUrl, `${s.name} logo`) };
      });
    case "projects":
      return items(raw, PROJECT, "name").map((p) => {
        if (!p.name.trim()) throw new Error("Every project needs a name");
        return p;
      });
    case "personal":
      return items(raw, PERSONAL, "name").map((p) => ({
        ...p,
        github: safeLink(p.github, `${p.name} GitHub`),
        live: safeLink(p.live, `${p.name} live link`),
      }));
    case "education":
      return items(raw, EDUCATION, "title").map((e) => {
        if (!LEVELS.includes(e.level)) throw new Error(`${e.title}: unknown level`);
        return e;
      });
    case "ai": {
      const ai = mergeOver(defaults.ai, raw);
      return { ...ai, context: items(ai.context, AI_CONTEXT, "title") };
    }
    case "theme": {
      const t = mergeOver(defaults.theme, raw);
      for (const [k, v] of Object.entries(t)) if (!HEX.test(v)) throw new Error(`Theme ${k}: must be #RRGGBB`);
      return t;
    }
    case "branding": {
      const b = mergeOver(defaults.branding, raw);
      return {
        ...b,
        logoUrl: safeUrl(b.logoUrl, "Logo"),
        faviconUrl: safeUrl(b.faviconUrl, "Favicon"),
        heroImageUrl: safeUrl(b.heroImageUrl, "Hero image"),
        aboutImageUrl: safeUrl(b.aboutImageUrl, "About image"),
      };
    }
    case "profile": {
      const p = mergeOver(defaults.profile, raw);
      for (const k of ["companyUrl", "linkedin", "github", "instagram", "facebook", "cv", "oldPortfolio"] as const) {
        p[k] = safeLink(p[k], k);
      }
      return p;
    }
    case "text": {
      const t = mergeOver(defaults.text, raw);
      // Section ids are fixed (they are anchors on the page) — only labels change.
      const labels = new Map(t.nav.map((n) => [n.id, n.label]));
      t.nav = defaults.text.nav.map((n) => ({ id: n.id, label: labels.get(n.id) || n.label }));
      return t;
    }
  }
}

// ---------------------------------------------------------------------------
// Read / write
// ---------------------------------------------------------------------------
export async function readSection(key: SectionKey) {
  const defaults = await getDefaults();
  const doc = await (await getDb()).collection<SectionDoc>("content").findOne({ _id: key });
  return {
    data: doc ? mergeOver(defaults[key], doc.data) : defaults[key],
    defaults: defaults[key],
    customized: !!doc,
    updatedAt: doc?.updatedAt ?? null,
  };
}

export async function writeSection(key: SectionKey, raw: unknown, by: string) {
  const defaults = await getDefaults();
  const data = normalizeSection(key, raw, defaults);
  const size = JSON.stringify(data).length;
  if (size > 400_000) throw new Error("Section is too large (400 KB max)");
  const db = await getDb();
  const updatedAt = new Date();
  await db.collection<SectionDoc>("content").updateOne(
    { _id: key },
    { $set: { data, updatedAt, updatedBy: by } },
    { upsert: true }
  );
  // Keep the last 20 versions of every section for recovery.
  await db.collection("content_history").insertOne({ section: key, data, savedAt: updatedAt, savedBy: by });
  const old = await db
    .collection("content_history")
    .find({ section: key })
    .sort({ savedAt: -1 })
    .skip(20)
    .project({ _id: 1 })
    .toArray();
  if (old.length) await db.collection("content_history").deleteMany({ _id: { $in: old.map((o) => o._id) } });
  return { data, updatedAt };
}

export async function deleteSection(key: SectionKey) {
  await (await getDb()).collection<SectionDoc>("content").deleteOne({ _id: key });
}

export async function sectionStatus() {
  const docs = await (await getDb())
    .collection<SectionDoc>("content")
    .find({}, { projection: { updatedAt: 1 } })
    .toArray();
  return Object.fromEntries(docs.map((d) => [d._id, d.updatedAt]));
}

/** Tells the portfolio to drop its cache so the change is live immediately. */
export async function revalidatePortfolio(): Promise<{ ok: boolean; error?: string }> {
  const base = getPortfolioUrl();
  const secret = getControlSecret();
  if (!base || !secret) return { ok: false, error: "PORTFOLIO_URL or CONTROL_SECRET missing" };
  try {
    const res = await fetch(`${base}/api/revalidate`, {
      method: "POST",
      headers: { "x-control-secret": secret },
      cache: "no-store",
    });
    return res.ok ? { ok: true } : { ok: false, error: `Portfolio answered ${res.status}` };
  } catch {
    return { ok: false, error: `Portfolio not reachable at ${base}` };
  }
}
