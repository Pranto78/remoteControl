"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, KeyRound, Palette, RotateCcw, Save, Undo2, UserRound } from "lucide-react";
import { ColorField, ImageField, TextField } from "@/components/editor/fields";
import { initials } from "@/components/UserMenu";
import {
  COLOR_DEFAULTS, COLOR_KEYS, PANEL_DEFAULT_NAME, PANEL_DEFAULT_TAGLINE, PANEL_EMPTY, panelCss,
  type PanelColors, type PanelSettings,
} from "@/lib/panel-css";

export type Tab = "profile" | "password" | "appearance";
type Status = { kind: "ok" | "error"; msg: string } | null;

const TABS: { id: Tab; label: string; icon: typeof UserRound }[] = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "password", label: "Password", icon: KeyRound },
  { id: "appearance", label: "Panel appearance", icon: Palette },
];

async function send(url: string, method: string, body: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json;
}

export default function SettingsView({
  tab: initialTab, profile, profileError, panel,
}: {
  tab: Tab; profile: { email: string; name: string }; profileError: string; panel: PanelSettings;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  useEffect(() => setTab(initialTab), [initialTab]); // avatar-menu links change ?tab=

  function go(t: Tab) {
    setTab(t);
    window.history.replaceState(null, "", `/settings?tab=${t}`);
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-desc">Your account and how this admin panel looks.</p>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Settings sections">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={`tab ${tab === id ? "on" : ""}`} onClick={() => go(id)}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {tab === "profile" && <ProfileSection profile={profile} loadError={profileError} />}
      {tab === "password" && <PasswordSection />}
      {tab === "appearance" && <AppearanceSection saved={panel} />}
    </>
  );
}

// ---------------------------------------------------------------------------
function ProfileSection({ profile, loadError }: { profile: { email: string; name: string }; loadError: string }) {
  const router = useRouter();
  const [name, setName] = useState(profile.name);
  const [savedName, setSavedName] = useState(profile.name);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(loadError ? { kind: "error", msg: `Could not load profile: ${loadError}` } : null);
  const dirty = name.trim() !== savedName;

  async function save() {
    setBusy(true);
    setStatus(null);
    try {
      const r = await send("/api/account", "PUT", { name });
      setSavedName(r.name);
      setName(r.name);
      setStatus({ kind: "ok", msg: "Name saved." });
      router.refresh();
    } catch (err) {
      setStatus({ kind: "error", msg: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card settings-card">
      <div className="settings-head">
        <span className="avatar avatar-xl" aria-hidden>{initials(name, profile.email)}</span>
        <div>
          <h2 className="card-title">{name.trim() || profile.email.split("@")[0]}</h2>
          <p className="card-desc" style={{ margin: 0 }}>{profile.email}</p>
        </div>
      </div>
      {status && <div className={`status ${status.kind}`}>{status.msg}</div>}
      <div className="grid grid-2">
        <TextField label="Display name" value={name} onChange={setName} placeholder="e.g. Fahim Shahriyar" hint="shown in the top bar" />
        <label className="field">
          <span className="label">Sign-in email <span className="hint">set in .env (ADMIN_EMAIL)</span></span>
          <input className="input mono" value={profile.email} readOnly disabled />
        </label>
      </div>
      <div className="settings-actions">
        <button className="btn" onClick={() => setName(savedName)} disabled={!dirty || busy}><Undo2 size={15} /> Discard</button>
        <button className="btn btn-primary" onClick={save} disabled={!dirty || busy}>
          {busy ? <span className="loader-ring loader-ring-sm" aria-hidden /> : <Save size={15} />} {busy ? "Saving" : "Save name"}
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
function PasswordSection() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  const rules = [
    { ok: next.length >= 10, label: "At least 10 characters" },
    { ok: !!next && next === confirm, label: "Both new passwords match" },
    { ok: !!next && next !== current, label: "Different from the current one" },
  ];
  const strength = Math.min(4, [next.length >= 10, next.length >= 14, /[A-Z]/.test(next) && /[a-z]/.test(next), /\d/.test(next) && /[^A-Za-z0-9]/.test(next)].filter(Boolean).length);
  const canSave = !!current && rules.every((r) => r.ok) && !busy;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    setBusy(true);
    setStatus(null);
    try {
      await send("/api/account/password", "POST", { current, next });
      setCurrent("");
      setNext("");
      setConfirm("");
      setStatus({ kind: "ok", msg: "Password changed. Use the new one next time you sign in." });
    } catch (err) {
      setStatus({ kind: "error", msg: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  const type = show ? "text" : "password";
  return (
    <form className="card settings-card" onSubmit={save}>
      <h2 className="card-title">Change password</h2>
      <p className="card-desc">You stay signed in here. <span className="mono">npm run seed:admin</span> resets it to the .env password.</p>
      {status && <div className={`status ${status.kind}`}>{status.msg}</div>}
      <div className="grid grid-2">
        <label className="field span-2">
          <span className="label">Current password</span>
          <input className="input" type={type} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </label>
        <label className="field">
          <span className="label">New password</span>
          <input className="input" type={type} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          <span className="strength" data-s={next ? strength : 0} aria-hidden><i /><i /><i /><i /></span>
        </label>
        <label className="field">
          <span className="label">Confirm new password</span>
          <input className="input" type={type} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
      </div>
      <ul className="rules">
        {rules.map((r) => (
          <li key={r.label} className={r.ok ? "ok" : ""}><Check size={13} /> {r.label}</li>
        ))}
      </ul>
      <div className="settings-actions">
        <label className="toggle"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords</label>
        <span className="spacer" />
        <button className="btn btn-primary" disabled={!canSave}>
          {busy ? <span className="loader-ring loader-ring-sm" aria-hidden /> : <KeyRound size={15} />} {busy ? "Saving" : "Change password"}
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
const COLOR_LABELS: Record<keyof PanelColors, [string, string]> = {
  primary: ["Primary", "buttons, links, focus"],
  secondary: ["Secondary", "gradients, highlights"],
  railFrom: ["Sidebar top", "gradient start"],
  railTo: ["Sidebar bottom", "gradient end"],
  railActive: ["Sidebar active", "current page marker"],
};

const PRESETS: { name: string; colors: PanelColors }[] = [
  { name: "Indigo", colors: PANEL_EMPTY.colors },
  { name: "Ocean", colors: { primary: "#0284c7", secondary: "#6366f1", railFrom: "#0c4a6e", railTo: "#082f49", railActive: "#7dd3fc" } },
  { name: "Emerald", colors: { primary: "#059669", secondary: "#0ea5e9", railFrom: "#065f46", railTo: "#022c22", railActive: "#6ee7b7" } },
  { name: "Sunset", colors: { primary: "#e11d48", secondary: "#f59e0b", railFrom: "#6b0f2a", railTo: "#1f0a14", railActive: "#fda4af" } },
  { name: "Graphite", colors: { primary: "#475569", secondary: "#14b8a6", railFrom: "#1e293b", railTo: "#0f172a", railActive: "#5eead4" } },
  { name: "Daylight", colors: { primary: "#4f46e5", secondary: "#14b8a6", railFrom: "#ffffff", railTo: "#e6e9f4", railActive: "#4f46e5" } },
];

const same = (a: PanelSettings, b: PanelSettings) => JSON.stringify(a) === JSON.stringify(b);

function AppearanceSection({ saved: initial }: { saved: PanelSettings }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [p, setP] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const dirty = !same(p, saved);
  const setColor = (k: keyof PanelColors, v: string) => setP((x) => ({ ...x, colors: { ...x.colors, [k]: v } }));
  const fill = (c: PanelColors) => Object.fromEntries(COLOR_KEYS.map((k) => [k, c[k] || COLOR_DEFAULTS[k]])) as PanelColors;

  // Live preview: swap the saved colors for the ones being edited, across the whole panel.
  useEffect(() => {
    const server = document.getElementById("panel-theme") as HTMLStyleElement | null;
    let el = document.getElementById("panel-preview") as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement("style");
      el.id = "panel-preview";
      document.head.appendChild(el);
    }
    if (server?.sheet) server.sheet.disabled = true;
    el.textContent = panelCss(p.colors);
  }, [p.colors]);
  useEffect(
    () => () => {
      document.getElementById("panel-preview")?.remove();
      const server = document.getElementById("panel-theme") as HTMLStyleElement | null;
      if (server?.sheet) server.sheet.disabled = false;
    },
    []
  );

  async function save() {
    setBusy(true);
    setStatus(null);
    try {
      const r = (await send("/api/panel", "PUT", p)) as PanelSettings;
      setSaved(r);
      setP(r);
      setStatus({ kind: "ok", msg: "Saved — the sidebar, login page and browser tab now use it." });
      router.refresh();
    } catch (err) {
      setStatus({ kind: "error", msg: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  const activePreset = PRESETS.find((x) => JSON.stringify(x.colors) === JSON.stringify(p.colors))?.name;

  return (
    <>
      <div className="settings-bar">
        <span className="hint">Colors preview live as you change them. Save to keep them.</span>
        <span className="spacer" />
        {!same(p, PANEL_EMPTY) && (
          <button className="btn btn-ghost btn-sm" onClick={() => setP(PANEL_EMPTY)} disabled={busy} title="Built-in name, logo and colors">
            <RotateCcw size={14} /> Reset to default
          </button>
        )}
        <button className="btn" onClick={() => setP(saved)} disabled={!dirty || busy}><Undo2 size={15} /> Discard</button>
        <button className="btn btn-primary" onClick={save} disabled={!dirty || busy}>
          {busy ? <span className="loader-ring loader-ring-sm" aria-hidden /> : <Save size={15} />} {busy ? "Saving" : dirty ? "Save appearance" : "Saved"}
        </button>
      </div>
      {status && <div className={`status ${status.kind}`}>{status.msg}</div>}

      <section className="card">
        <h2 className="card-title">Identity</h2>
        <p className="card-desc">Shown in the sidebar, on the login page and in the browser tab.</p>
        <div className="grid grid-2">
          <TextField label="Panel name" value={p.name} onChange={(v) => setP({ ...p, name: v.slice(0, 40) })} placeholder={PANEL_DEFAULT_NAME} />
          <TextField label="Tagline" value={p.tagline} onChange={(v) => setP({ ...p, tagline: v.slice(0, 60) })} placeholder={PANEL_DEFAULT_TAGLINE} />
          <div className="span-2">
            <ImageField
              small
              label="Logo"
              hint="square PNG / WebP works best"
              fallbackNote="Default orb"
              value={p.logoUrl}
              onChange={(v) => setP({ ...p, logoUrl: v })}
            />
          </div>
        </div>
      </section>

      <section className="card">
        <h2 className="card-title">Colors</h2>
        <p className="card-desc">Pick a preset or set each color. Night mode uses a lighter version of Primary and Secondary automatically.</p>
        <div className="presets">
          {PRESETS.map((x) => {
            const c = fill(x.colors);
            return (
              <button key={x.name} type="button" className={`preset ${activePreset === x.name ? "on" : ""}`} onClick={() => setP({ ...p, colors: x.colors })}>
                <span className="preset-swatch" style={{ background: `linear-gradient(160deg, ${c.railFrom}, ${c.railTo})` }}>
                  <i style={{ background: c.primary }} />
                  <i style={{ background: c.secondary }} />
                  <i style={{ background: c.railActive }} />
                </span>
                {x.name}
              </button>
            );
          })}
        </div>
        <div className="grid grid-3" style={{ marginTop: 18 }}>
          {COLOR_KEYS.map((k) => (
            <ColorField
              key={k}
              label={COLOR_LABELS[k][0]}
              hint={
                p.colors[k] ? (
                  <button type="button" className="link-btn" onClick={() => setColor(k, "")}>Use default</button>
                ) : (
                  COLOR_LABELS[k][1]
                )
              }
              value={p.colors[k] || COLOR_DEFAULTS[k]}
              onChange={(v) => setColor(k, v.toLowerCase() === COLOR_DEFAULTS[k] ? "" : v.toLowerCase())}
            />
          ))}
        </div>
      </section>
    </>
  );
}
