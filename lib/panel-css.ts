// Admin-panel appearance (name, logo, colors). Pure helpers shared by server and browser.
// This is the look of remoteControl itself — not the portfolio's branding.

export type PanelColors = {
  primary: string;
  secondary: string;
  railFrom: string;
  railTo: string;
  railActive: string;
};
export type PanelSettings = { name: string; tagline: string; logoUrl: string; colors: PanelColors };

/** Empty string = "use the built-in default". */
export const PANEL_EMPTY: PanelSettings = {
  name: "",
  tagline: "",
  logoUrl: "",
  colors: { primary: "", secondary: "", railFrom: "", railTo: "", railActive: "" },
};
export const PANEL_DEFAULT_NAME = "remoteControl";
export const PANEL_DEFAULT_TAGLINE = "Portfolio admin";
export const COLOR_DEFAULTS: PanelColors = {
  primary: "#4f46e5",
  secondary: "#14b8a6",
  railFrom: "#2a2370",
  railTo: "#16123f",
  railActive: "#5eead4",
};
export const COLOR_KEYS = Object.keys(COLOR_DEFAULTS) as (keyof PanelColors)[];

export const HEX6 = /^#[0-9a-fA-F]{6}$/;
export const MEDIA_LOGO = /^\/api\/media\/([a-f0-9]{24})$/;
const HTTPS_URL = /^https:\/\/[^\s"'<>()\\]{1,500}$/;

export function isValidLogoUrl(url: string) {
  return url === "" || MEDIA_LOGO.test(url) || HTTPS_URL.test(url);
}

/** Where to load the logo from. Uploaded logos go through a public route so the login page can show them. */
export function logoSrc(url: string): string | null {
  const m = MEDIA_LOGO.exec(url);
  if (m) return `/api/panel/logo?v=${m[1]}`;
  return HTTPS_URL.test(url) ? url : null;
}

function luminance(hex: string) {
  const c = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/**
 * CSS that overrides the design tokens in globals.css. Only validated #rrggbb values are
 * ever written, so the result is safe to put in a <style> tag. Returns "" when all defaults.
 * `html:root` beats the stylesheet's `:root` regardless of load order.
 */
export function panelCss(c: PanelColors): string {
  const light: string[] = [];
  const dark: string[] = [];
  const ok = (v: string) => HEX6.test(v);

  if (ok(c.primary)) {
    light.push(`--accent:${c.primary}`, `--glow:${c.primary}24`);
    dark.push(`--accent:color-mix(in srgb,${c.primary} 68%,#fff)`, `--glow:${c.primary}33`);
  }
  if (ok(c.secondary)) {
    light.push(`--accent2:${c.secondary}`);
    dark.push(`--accent2:color-mix(in srgb,${c.secondary} 80%,#fff)`);
  }
  if (ok(c.railFrom) || ok(c.railTo)) {
    const from = ok(c.railFrom) ? c.railFrom : COLOR_DEFAULTS.railFrom;
    const to = ok(c.railTo) ? c.railTo : COLOR_DEFAULTS.railTo;
    const g = `linear-gradient(170deg,${from},${to} 70%)`;
    light.push(`--rail:${g}`);
    dark.push(`--rail:${g}`);
    // Light sidebar → switch its text/icons to dark so they stay readable.
    if ((luminance(from) + luminance(to)) / 2 > 0.45) {
      light.push("--rail-fg:#3d3b5c", "--rail-strong:#0f0d2c", "--rail-tint:15,13,44");
    }
  }
  if (ok(c.railActive)) light.push(`--rail-active:${c.railActive}`);

  if (!light.length) return "";
  const d = dark.join(";");
  return (
    `html:root{${light.join(";")}}` +
    (d ? `html:root[data-theme="dark"]{${d}}@media (prefers-color-scheme:dark){html:root:not([data-theme="light"]){${d}}}` : "")
  );
}

/** Validate untrusted input (API body / DB doc). Unknown or bad values fall back to default (""). */
export function parsePanel(input: unknown): { ok: true; value: PanelSettings } | { ok: false; error: string } {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const name = str(o.name);
  const tagline = str(o.tagline);
  const logoUrl = str(o.logoUrl);
  if (name.length > 40) return { ok: false, error: "Panel name: 40 characters max." };
  if (tagline.length > 60) return { ok: false, error: "Tagline: 60 characters max." };
  if (!isValidLogoUrl(logoUrl)) return { ok: false, error: "Logo must be an uploaded image or an https:// link." };
  const rawColors = (o.colors && typeof o.colors === "object" ? o.colors : {}) as Record<string, unknown>;
  const colors = { ...PANEL_EMPTY.colors };
  for (const k of COLOR_KEYS) {
    const v = str(rawColors[k]);
    if (v && !HEX6.test(v)) return { ok: false, error: `Color "${k}" must look like #4f46e5.` };
    colors[k] = v.toLowerCase();
  }
  return { ok: true, value: { name, tagline, logoUrl, colors } };
}
