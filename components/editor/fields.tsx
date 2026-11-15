"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowUp, ArrowDown, Trash2, Plus, ChevronDown, ChevronRight, Upload, X, Search, Copy,
} from "lucide-react";
import { ALL_ICONS, GENERAL_ICONS, TECH_ICONS, resolveIcon } from "@/lib/icons";

// ---------------------------------------------------------------------------
// Basic inputs
// ---------------------------------------------------------------------------
export function TextField({
  label, value, onChange, hint, placeholder, className, mono,
}: {
  label: string; value: string; onChange: (v: string) => void; hint?: ReactNode;
  placeholder?: string; className?: string; mono?: boolean;
}) {
  return (
    <label className={`field ${className ?? ""}`}>
      <span className="label">{label}{hint && <span className="hint">{hint}</span>}</span>
      <input className={`input ${mono ? "mono" : ""}`} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function TextArea({
  label, value, onChange, hint, rows = 3, className, placeholder,
}: {
  label: string; value: string; onChange: (v: string) => void; hint?: ReactNode;
  rows?: number; className?: string; placeholder?: string;
}) {
  return (
    <label className={`field ${className ?? ""}`}>
      <span className="label">{label}{hint && <span className="hint">{hint}</span>}</span>
      <textarea className="textarea" rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function Select<T extends string>({
  label, value, onChange, options, className,
}: {
  label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; className?: string;
}) {
  return (
    <label className={`field ${className ?? ""}`}>
      <span className="label">{label}</span>
      <select className="select" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

// ---------------------------------------------------------------------------
// List of strings (bullets, typewriter lines, bucket list…)
// ---------------------------------------------------------------------------
export function StringList({
  label, values, onChange, hint, placeholder, addLabel = "Add",
}: {
  label: string; values: string[]; onChange: (v: string[]) => void; hint?: ReactNode;
  placeholder?: string; addLabel?: string;
}) {
  const set = (i: number, v: string) => onChange(values.map((x, j) => (j === i ? v : x)));
  return (
    <div className="field">
      <span className="label">{label}{hint && <span className="hint">{hint}</span>}</span>
      <div className="strlist">
        {values.map((v, i) => (
          <div className="input-row" key={i}>
            <input className="input" value={v} placeholder={placeholder} onChange={(e) => set(i, e.target.value)} />
            <button type="button" className="btn btn-ghost btn-icon" title="Move up" disabled={i === 0} onClick={() => onChange(move(values, i, -1))}><ArrowUp size={14} /></button>
            <button type="button" className="btn btn-ghost btn-icon" title="Move down" disabled={i === values.length - 1} onClick={() => onChange(move(values, i, 1))}><ArrowDown size={14} /></button>
            <button type="button" className="btn btn-ghost btn-icon" title="Remove" onClick={() => onChange(values.filter((_, j) => j !== i))}><X size={14} /></button>
          </div>
        ))}
        <div><button type="button" className="btn btn-sm" onClick={() => onChange([...values, ""])}><Plus size={13} /> {addLabel}</button></div>
      </div>
    </div>
  );
}

export function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const out = [...arr];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------
const HEX = /^#[0-9a-fA-F]{6}$/;

export function ColorField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: ReactNode }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]); // follow Discard / Reset
  const shown = draft;
  return (
    <div className="field">
      <span className="label">{label}{hint && <span className="hint">{hint}</span>}</span>
      <div className="color-row">
        <input type="color" className="color-swatch" value={HEX.test(value) ? value : "#000000"} onChange={(e) => { setDraft(e.target.value); onChange(e.target.value); }} />
        <input
          className="input mono"
          value={shown}
          maxLength={7}
          onChange={(e) => { setDraft(e.target.value); if (HEX.test(e.target.value)) onChange(e.target.value); }}
          style={{ borderColor: HEX.test(shown) ? undefined : "var(--danger)" }}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Image: upload to MongoDB, or paste an https link
// ---------------------------------------------------------------------------
export function ImageField({
  label, value, onChange, hint, fallbackNote = "Using the image from the code", small,
}: {
  label: string; value: string; onChange: (v: string) => void; hint?: ReactNode; fallbackNote?: string; small?: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed");
      onChange(json.url);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const size = small ? 64 : 120;
  return (
    <div className="field">
      <span className="label">{label}{hint && <span className="hint">{hint}</span>}</span>
      <div className="image-field">
        <div className="image-preview" style={{ width: size, height: size }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value ? <img src={value} alt="" /> : <span>{fallbackNote}</span>}
        </div>
        <div className="image-controls">
          <div className="row">
            <button type="button" className="btn btn-sm" disabled={busy} onClick={() => fileRef.current?.click()}>
              {busy ? <span className="loader-ring loader-ring-sm" aria-hidden /> : <Upload size={13} />} {busy ? "Uploading" : "Upload image"}
            </button>
            {value && (
              <button type="button" className="btn btn-sm btn-danger" onClick={() => onChange("")}>
                <X size={13} /> Use original
              </button>
            )}
          </div>
          <input
            className="input mono"
            placeholder="…or paste an https:// image link"
            value={value}
            onChange={(e) => onChange(e.target.value.trim())}
          />
          <span className="hint">PNG, JPG, WebP, GIF, AVIF or ICO · max 4 MB</span>
          {error && <span className="hint" style={{ color: "var(--danger)" }}>{error}</span>}
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/x-icon,.ico"
            hidden
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Icon picker (shared registry — same keys the portfolio renders)
// ---------------------------------------------------------------------------
export function IconPicker({
  label, value, onChange, set = "all", allowNone = true,
}: {
  label: string; value: string; onChange: (v: string) => void; set?: "tech" | "general" | "all"; allowNone?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const pool = set === "tech" ? TECH_ICONS : set === "general" ? GENERAL_ICONS : ALL_ICONS;
  const keys = useMemo(
    () => Object.keys(pool).filter((k) => k.toLowerCase().includes(q.toLowerCase())),
    [pool, q]
  );
  const Current = resolveIcon(value);
  const pretty = (k: string) => k.replace(/^(Si|Lu|Fa|Tb)(Brand)?/, "");

  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="input-row">
        <button type="button" className="icon-btn" onClick={() => setOpen(true)} title="Choose icon">
          {Current ? <Current size={18} /> : <Search size={15} className="muted" />}
        </button>
        <span className="muted mono" style={{ fontSize: 12 }}>{value ? pretty(value) : "No icon"}</span>
      </div>
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <Search size={16} className="muted" />
              <input className="input" autoFocus placeholder="Search icons (react, mongo, plane…)" value={q} onChange={(e) => setQ(e.target.value)} />
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setOpen(false)}><X size={16} /></button>
            </div>
            <div className="modal-body">
              <div className="icon-grid">
                {allowNone && (
                  <button type="button" className={`icon-cell ${!value ? "selected" : ""}`} onClick={() => { onChange(""); setOpen(false); }}>
                    <X size={20} /> none
                  </button>
                )}
                {keys.map((k) => {
                  const Icon = pool[k];
                  return (
                    <button type="button" key={k} className={`icon-cell ${value === k ? "selected" : ""}`} onClick={() => { onChange(k); setOpen(false); }}>
                      <Icon size={22} />
                      {pretty(k)}
                    </button>
                  );
                })}
              </div>
              {!keys.length && <div className="empty">No icon matches — upload a logo image instead.</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Repeatable items (skills, projects, education…) with reorder / duplicate / delete
// ---------------------------------------------------------------------------
export function newId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 7)}`;
}

export function ItemList<T extends { id: string }>({
  items, onChange, render, title, subtitle, badges, create, addLabel, empty = "Nothing here yet.",
}: {
  items: T[];
  onChange: (items: T[]) => void;
  render: (item: T, update: (patch: Partial<T>) => void) => ReactNode;
  title: (item: T) => ReactNode;
  subtitle?: (item: T) => ReactNode;
  badges?: (item: T) => ReactNode;
  create: () => T;
  addLabel: string;
  empty?: string;
}) {
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setOpenIds((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const update = (i: number, patch: Partial<T>) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <div className="items">
      {!items.length && <div className="empty">{empty}</div>}
      {items.map((item, i) => {
        const isOpen = openIds.has(item.id);
        return (
          <div className="item" key={item.id}>
            <div className="item-head" onClick={() => toggle(item.id)}>
              {isOpen ? <ChevronDown size={16} className="muted" /> : <ChevronRight size={16} className="muted" />}
              <span className="item-title">
                {title(item)}
                {subtitle && <span className="item-sub">{subtitle(item)}</span>}
              </span>
              {badges?.(item)}
              <span className="item-actions" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="btn btn-ghost btn-icon" title="Move up" disabled={i === 0} onClick={() => onChange(move(items, i, -1))}><ArrowUp size={14} /></button>
                <button type="button" className="btn btn-ghost btn-icon" title="Move down" disabled={i === items.length - 1} onClick={() => onChange(move(items, i, 1))}><ArrowDown size={14} /></button>
                <button
                  type="button" className="btn btn-ghost btn-icon" title="Duplicate"
                  onClick={() => {
                    const copy = { ...structuredClone(item), id: newId(item.id.replace(/-[a-z0-9]{5}$/, "")) };
                    onChange([...items.slice(0, i + 1), copy, ...items.slice(i + 1)]);
                    setOpenIds((s) => new Set(s).add(copy.id));
                  }}
                ><Copy size={14} /></button>
                <button
                  type="button" className="btn btn-ghost btn-icon" title="Delete"
                  onClick={() => confirm("Delete this item? (It's only gone after you Save.)") && onChange(items.filter((_, j) => j !== i))}
                ><Trash2 size={14} color="var(--danger)" /></button>
              </span>
            </div>
            {isOpen && <div className="item-body">{render(item, (patch) => update(i, patch))}</div>}
          </div>
        );
      })}
      <div>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const n = create();
            onChange([...items, n]);
            setOpenIds((s) => new Set(s).add(n.id));
          }}
        >
          <Plus size={15} /> {addLabel}
        </button>
      </div>
    </div>
  );
}
