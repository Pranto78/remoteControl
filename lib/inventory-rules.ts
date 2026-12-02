// Inventory ("Others" → Inventory): a private list of things and sites, and where they are.
// Pure rules shared by the API (validation) and the browser (input limits, search).

export type InventoryInput = {
  title: string;
  /** Free text: "Website", "Bag", "Wallet"… */
  type: string;
  /** Free text: "Movie", "E-commerce"… Optional. */
  genre: string;
  /** Where it is: "Bedroom drawer, 2nd shelf". Optional. */
  location: string;
  tags: string[];
  /** Optional http(s) link, e.g. the website itself. */
  url: string;
  /** Optional logo: an uploaded image (/api/media/<id>) or an https image link. */
  logoUrl: string;
};
export type InventoryItem = InventoryInput & { id: string; createdAt: string; updatedAt: string };

export const INVENTORY_LIMITS = { title: 120, type: 40, genre: 40, location: 200, tag: 30, tags: 15, url: 500, items: 5000 } as const;

export const EMPTY_INVENTORY_INPUT: InventoryInput = { title: "", type: "", genre: "", location: "", tags: [], url: "", logoUrl: "" };

const LINK = /^https?:\/\/[^\s"'<>\\]+$/i;
const IMAGE = /^(\/api\/media\/[a-f0-9]{24}|https:\/\/[^\s"'<>()\\]+)$/i;

/** "example.com/x" → "https://example.com/x"; anything already with a scheme is left alone. */
export function normalizeLink(v: string): string {
  return v && !/^[a-z][a-z0-9+.-]*:/i.test(v) ? `https://${v}` : v;
}

/** Host for display: "https://www.example.com/a" → "example.com". */
export function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Trim, collapse whitespace and drop control characters. */
export function cleanText(v: unknown): string {
  return typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : "";
}

/** Clean, drop empties and duplicates (case-insensitive), keep the first spelling. */
export function cleanTags(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of v) {
    const t = cleanText(raw);
    const k = t.toLowerCase();
    if (t && !seen.has(k)) {
      seen.add(k);
      out.push(t);
    }
  }
  return out;
}

export function parseInventoryInput(raw: unknown): { ok: true; value: InventoryInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Invalid item." };
  const o = raw as Record<string, unknown>;
  const L = INVENTORY_LIMITS;
  const value: InventoryInput = {
    title: cleanText(o.title),
    type: cleanText(o.type),
    genre: cleanText(o.genre),
    location: cleanText(o.location),
    tags: cleanTags(o.tags),
    url: normalizeLink(cleanText(o.url).replace(/\s/g, "")),
    logoUrl: cleanText(o.logoUrl).replace(/\s/g, ""),
  };
  if (!value.title) return { ok: false, error: "Title is required." };
  if (!value.type) return { ok: false, error: "Type is required." };
  if (value.title.length > L.title) return { ok: false, error: `Title: ${L.title} characters max.` };
  if (value.type.length > L.type) return { ok: false, error: `Type: ${L.type} characters max.` };
  if (value.genre.length > L.genre) return { ok: false, error: `Genre: ${L.genre} characters max.` };
  if (value.location.length > L.location) return { ok: false, error: `Location: ${L.location} characters max.` };
  if (value.tags.length > L.tags) return { ok: false, error: `${L.tags} tags max.` };
  if (value.tags.some((t) => t.length > L.tag)) return { ok: false, error: `Each tag: ${L.tag} characters max.` };
  if (value.url.length > L.url || (value.url && !LINK.test(value.url))) return { ok: false, error: "Link: use a web address like https://example.com" };
  if (value.logoUrl.length > L.url || (value.logoUrl && !IMAGE.test(value.logoUrl))) return { ok: false, error: "Logo: upload an image or paste an https:// image link." };
  return { ok: true, value };
}

/** Every word of the query must appear in title, type, genre, location or a tag. */
export function matchesQuery(item: InventoryInput, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = [item.title, item.type, item.genre, item.location, item.url, ...item.tags].join(" \u0001 ").toLowerCase();
  return words.every((w) => hay.includes(w));
}
