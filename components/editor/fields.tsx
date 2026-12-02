"use client";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  ArrowUp, ArrowDown, Trash2, Plus, ChevronDown, ChevronRight, Upload, X, Search, Copy, Check,
} from "lucide-react";
import { ALL_ICONS, GENERAL_ICONS, TECH_ICONS, resolveIcon } from "@/lib/icons";
import { alerts } from "@/components/Alerts";

// ---------------------------------------------------------------------------
// Modal layer: rendered on <body> (above rail + top bar, never clipped by a card),
// closes on backdrop click / Esc, locks page scroll, gives focus back on close.
// ---------------------------------------------------------------------------
export function ModalLayer({
  onClose, label, labelledBy, children,
}: {
  onClose: () => void; label?: string; labelledBy?: string; children: ReactNode;
}) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
    };
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      back?.focus?.();
    };
  }, []);

  // React events bubble through portals to the React parent (e.g. an item header that
  // toggles open/closed), so stop them at the layer.
  return createPortal(
    <div
      className="modal-backdrop"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={labelledBy ? undefined : label}
        aria-labelledby={labelledBy}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

// ---------------------------------------------------------------------------
// Clickable status chip with a compact menu anchored to it (e.g. On site / AI only).
// Keys: type to filter, 1–9 to pick, ↑/↓ + Enter, Esc to close.
// ---------------------------------------------------------------------------
export type ChoiceOption<T extends string> = {
  value: T;
  chip: string;
  label: string;
  description: string;
  icon: ComponentType<{ size?: number }>;
  tone: "on" | "off";
};

const MENU_W = 232;

export function ChoiceChip<T extends string>({
  value, options, onChange, placeholder = "Change…",
}: {
  value: T; options: ChoiceOption<T>[]; onChange: (v: T) => void; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value) ?? options[0];
  const shown = options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase()));

  function close(refocus = true) {
    setOpen(false);
    setQ("");
    setPos(null);
    if (refocus) btnRef.current?.focus();
  }
  function pick(o: ChoiceOption<T>) {
    onChange(o.value);
    close();
  }

  // Anchor under the chip (right-aligned), flip above when there's no room; follow scroll/resize.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const b = btnRef.current?.getBoundingClientRect();
      if (!b) return;
      const h = menuRef.current?.offsetHeight ?? 0;
      const left = Math.max(8, Math.min(b.right - MENU_W, innerWidth - MENU_W - 8));
      const below = b.bottom + 6;
      const top = below + h > innerHeight - 8 && b.top - 6 - h > 8 ? b.top - 6 - h : below;
      setPos({ top, left });
    };
    place();
    addEventListener("resize", place);
    addEventListener("scroll", place, true);
    return () => {
      removeEventListener("resize", place);
      removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => setHi(0), [q]);

  function onKey(e: React.KeyboardEvent) {
    e.stopPropagation();
    if (e.key === "Escape") return close();
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = shown.length || 1;
      setHi((h) => (h + (e.key === "ArrowDown" ? 1 : -1) + n) % n);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (shown[hi]) pick(shown[hi]);
    } else if (!q && /^[1-9]$/.test(e.key) && options[+e.key - 1]) {
      e.preventDefault();
      pick(options[+e.key - 1]);
    }
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={`badge badge-btn ${current.tone}`}
        onClick={(e) => {
          e.stopPropagation();
          if (open) close(false);
          else {
            setHi(Math.max(0, options.indexOf(current)));
            setOpen(true);
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={`${current.description} Click to change.`}
      >
        {current.chip} <ChevronDown size={11} aria-hidden />
      </button>
      {open &&
        createPortal(
          // React events bubble through portals to the item header, so stop them here.
          <div className="menu-catch" onClick={(e) => { e.stopPropagation(); close(false); }} onKeyDown={onKey}>
            <div
              ref={menuRef}
              className="menu"
              style={pos ? { top: pos.top, left: pos.left, width: MENU_W } : { visibility: "hidden", width: MENU_W }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="menu-search">
                <input
                  autoFocus
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={placeholder}
                  aria-label={placeholder}
                  aria-controls={listId}
                  aria-activedescendant={shown[hi] ? `${listId}-${shown[hi].value}` : undefined}
                />
                <kbd>Esc</kbd>
              </div>
              <div className="menu-list" role="listbox" id={listId}>
                {shown.map((o, i) => {
                  const Icon = o.icon;
                  const n = options.indexOf(o) + 1;
                  return (
                    <button
                      key={o.value}
                      id={`${listId}-${o.value}`}
                      type="button"
                      role="option"
                      aria-selected={o.value === value}
                      title={o.description}
                      className={`menu-item ${i === hi ? "hi" : ""}`}
                      onMouseEnter={() => setHi(i)}
                      onClick={() => pick(o)}
                    >
                      <span className={`menu-icon ${o.tone}`}><Icon size={15} /></span>
                      <span className="menu-label">{o.label}</span>
                      {o.value === value && <Check size={14} className="menu-check" aria-hidden />}
                      <span className="menu-num">{n}</span>
                    </button>
                  );
                })}
                {!shown.length && <div className="menu-empty">No match</div>}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Filter dropdown: a pill button that opens an anchored menu of options with
// counts. Multi-select (default) keeps the menu open; single-select closes on pick.
// Keys: type to search, ↑/↓ to move, Enter/Space to pick, Esc to close.
// ---------------------------------------------------------------------------
export type FilterOption = { value: string; label?: string; count?: number };

const FILTER_W = 264;

export function FilterSelect({
  label, icon: Icon, options, value, onChange, multiple = true, searchPlaceholder,
}: {
  label: string;
  icon?: ComponentType<{ size?: number }>;
  options: FilterOption[];
  value: string[];
  onChange: (v: string[]) => void;
  multiple?: boolean;
  searchPlaceholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const text = (o: FilterOption) => o.label ?? o.value;
  const shown = options.filter((o) => text(o).toLowerCase().includes(q.trim().toLowerCase()));
  const selected = new Set(value);
  const first = options.find((o) => selected.has(o.value));
  const summary = !value.length ? null : value.length === 1 && first ? text(first) : String(value.length);

  function close(refocus = true) {
    setOpen(false);
    setQ("");
    setPos(null);
    if (refocus) btnRef.current?.focus();
  }
  function toggle(o: FilterOption) {
    if (!multiple) {
      onChange(selected.has(o.value) ? [] : [o.value]);
      return close();
    }
    onChange(selected.has(o.value) ? value.filter((v) => v !== o.value) : [...value, o.value]);
  }

  // Anchor under the button (left-aligned), flip above when there's no room; follow scroll/resize.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const b = btnRef.current?.getBoundingClientRect();
      if (!b) return;
      const h = menuRef.current?.offsetHeight ?? 0;
      const left = Math.max(8, Math.min(b.left, innerWidth - FILTER_W - 8));
      const below = b.bottom + 6;
      const top = below + h > innerHeight - 8 && b.top - 6 - h > 8 ? b.top - 6 - h : below;
      setPos({ top, left });
    };
    place();
    addEventListener("resize", place);
    addEventListener("scroll", place, true);
    return () => {
      removeEventListener("resize", place);
      removeEventListener("scroll", place, true);
    };
  }, [open, shown.length]);

  useEffect(() => setHi(0), [q]);

  function onKey(e: React.KeyboardEvent) {
    e.stopPropagation();
    if (e.key === "Escape") return close();
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = shown.length || 1;
      setHi((h) => (h + (e.key === "ArrowDown" ? 1 : -1) + n) % n);
    } else if (e.key === "Enter" || (e.key === " " && !q)) {
      e.preventDefault();
      if (shown[hi]) toggle(shown[hi]);
    }
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={`filter-btn ${value.length ? "active" : ""} ${open ? "open" : ""}`}
        onClick={() => (open ? close(false) : setOpen(true))}
        disabled={!options.length}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={options.length ? `Filter by ${label.toLowerCase()}` : `No ${label.toLowerCase()} yet`}
      >
        {Icon && <Icon size={15} />}
        <span className="filter-btn-label">{label}</span>
        {summary && <span className={`filter-btn-value ${value.length > 1 || !first ? "count" : ""}`}>{summary}</span>}
        <ChevronDown size={15} className="filter-btn-chev" aria-hidden />
      </button>
      {open &&
        createPortal(
          <div className="menu-catch" onClick={(e) => { e.stopPropagation(); close(false); }} onKeyDown={onKey}>
            <div
              ref={menuRef}
              className="menu filter-menu"
              style={pos ? { top: pos.top, left: pos.left, width: FILTER_W } : { visibility: "hidden", width: FILTER_W }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="menu-search">
                <Search size={14} aria-hidden className="muted" />
                <input
                  autoFocus
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={searchPlaceholder ?? `Search ${label.toLowerCase()}…`}
                  aria-label={`Search ${label.toLowerCase()}`}
                  aria-controls={listId}
                  aria-activedescendant={shown[hi] ? `${listId}-${options.indexOf(shown[hi])}` : undefined}
                />
                <kbd>Esc</kbd>
              </div>
              <div className="menu-list" role="listbox" id={listId} aria-multiselectable={multiple || undefined} aria-label={label}>
                {shown.map((o, i) => {
                  const on = selected.has(o.value);
                  return (
                    <button
                      key={o.value}
                      id={`${listId}-${options.indexOf(o)}`}
                      type="button"
                      role="option"
                      aria-selected={on}
                      className={`menu-item ${i === hi ? "hi" : ""} ${on ? "on" : ""}`}
                      onMouseEnter={() => setHi(i)}
                      onClick={() => toggle(o)}
                    >
                      {multiple ? (
                        <span className={`filter-check ${on ? "on" : ""}`} aria-hidden>{on && <Check size={11} strokeWidth={3} />}</span>
                      ) : null}
                      <span className="menu-label">{text(o)}</span>
                      {o.count !== undefined && <span className="filter-count">{o.count}</span>}
                      {!multiple && on && <Check size={14} className="menu-check" aria-hidden />}
                    </button>
                  );
                })}
                {!shown.length && <div className="menu-empty">No match</div>}
              </div>
              {value.length > 0 && (
                <div className="filter-menu-foot">
                  <span>{value.length} selected</span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange([])}>Clear</button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Basic inputs
// ---------------------------------------------------------------------------
export function TextField({
  label, value, onChange, hint, placeholder, className, mono, suggestions, maxLength, required, autoFocus,
}: {
  label: string; value: string; onChange: (v: string) => void; hint?: ReactNode;
  placeholder?: string; className?: string; mono?: boolean;
  /** Values offered while typing (native autocomplete); free text is still allowed. */
  suggestions?: string[];
  maxLength?: number; required?: boolean; autoFocus?: boolean;
}) {
  const listId = useId();
  return (
    <label className={`field ${className ?? ""}`}>
      <span className="label">{label}{hint && <span className="hint">{hint}</span>}</span>
      <input
        className={`input ${mono ? "mono" : ""}`} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
        list={suggestions?.length ? listId : undefined} maxLength={maxLength} required={required} autoFocus={autoFocus}
      />
      {!!suggestions?.length && (
        <datalist id={listId}>{suggestions.map((s) => <option key={s} value={s} />)}</datalist>
      )}
    </label>
  );
}

// ---------------------------------------------------------------------------
// Tag input: Enter / comma adds, Backspace on an empty input removes the last,
// leaving the field also adds what's typed. Duplicates (any case) are ignored.
// ---------------------------------------------------------------------------
export function TagInput({
  label, values, onChange, hint, placeholder = "Type and press Enter", suggestions, maxTags, maxLength,
}: {
  label: string; values: string[]; onChange: (v: string[]) => void; hint?: ReactNode;
  placeholder?: string; suggestions?: string[]; maxTags?: number; maxLength?: number;
}) {
  const [draft, setDraft] = useState("");
  const inputId = useId();
  const listId = useId();
  const full = maxTags !== undefined && values.length >= maxTags;
  const add = (raw: string) => {
    const t = raw.replace(/,/g, " ").replace(/\s+/g, " ").trim();
    setDraft("");
    if (!t || full || values.some((v) => v.toLowerCase() === t.toLowerCase())) return;
    onChange([...values, t]);
  };
  const open = suggestions?.filter((s) => !values.some((v) => v.toLowerCase() === s.toLowerCase())) ?? [];
  return (
    <div className="field">
      <label className="label" htmlFor={inputId}>{label}{hint && <span className="hint">{hint}</span>}</label>
      <div className="tag-input" onClick={(e) => (e.currentTarget.querySelector("input") as HTMLInputElement | null)?.focus()}>
        {values.map((v, i) => (
          <span className="tag" key={v}>
            {v}
            <button type="button" aria-label={`Remove tag ${v}`} onClick={() => onChange(values.filter((_, j) => j !== i))}><X size={12} /></button>
          </span>
        ))}
        <input
          id={inputId} value={draft} maxLength={maxLength} disabled={full}
          placeholder={full ? `${maxTags} tags max` : values.length ? "" : placeholder}
          list={open.length ? listId : undefined}
          onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(draft);
            } else if (e.key === "Backspace" && !draft && values.length) {
              onChange(values.slice(0, -1));
            }
          }}
          onBlur={() => draft && add(draft)}
        />
        {!!open.length && <datalist id={listId}>{open.map((s) => <option key={s} value={s} />)}</datalist>}
      </div>
    </div>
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
  label, value, onChange, hint, fallbackNote = "Using the image from the code", small, clearLabel = "Use original",
}: {
  label: string; value: string; onChange: (v: string) => void; hint?: ReactNode; fallbackNote?: string; small?: boolean;
  /** Text of the button that clears the image. */
  clearLabel?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed");
      onChange(json.url);
    } catch (err) {
      alerts.error({ title: "Upload failed", text: (err as Error).message });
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
                <X size={13} /> {clearLabel}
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
        <ModalLayer onClose={() => setOpen(false)} label="Choose icon">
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
        </ModalLayer>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Repeatable items (skills, projects, education…) with reorder / duplicate / delete
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Collapsible card: a .card whose header toggles the body with an eased height
// animation. The body stays mounted (edits are never lost) and is `inert` while
// closed, so hidden fields can't be tabbed into or read by screen readers.
// ---------------------------------------------------------------------------
export function CollapsibleCard({
  title, description, summary, defaultOpen = false, children,
}: {
  title: string;
  description?: ReactNode;
  /** Short text on the right of the header, e.g. "8 hobbies". */
  summary?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  return (
    <section className={`card collapsible${open ? " is-open" : ""}`}>
      <button type="button" className="collapsible-head" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((o) => !o)}>
        <span className="collapsible-text">
          <span className="card-title">{title}</span>
          {description && <span className="card-desc">{description}</span>}
        </span>
        {summary != null && <span className="collapsible-summary">{summary}</span>}
        <ChevronDown size={18} className="collapsible-chev" aria-hidden />
      </button>
      <div id={bodyId} className="collapsible-body" inert={!open}>
        <div className="collapsible-inner">{children}</div>
      </div>
    </section>
  );
}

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
  badges?: (item: T, update: (patch: Partial<T>) => void) => ReactNode;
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
              {badges?.(item, (patch) => update(i, patch))}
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
                  onClick={async () => {
                    const ok = await alerts.confirm({
                      title: "Delete this item?",
                      text: "It's only gone for good after you Save — Discard brings it back.",
                      confirmText: "Delete",
                      danger: true,
                    });
                    if (ok) onChange(items.filter((x) => x.id !== item.id));
                  }}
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
