"use client";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { ExternalLink, Layers, MapPin, Pencil, Plus, Search, Shapes, Tag, Trash2, X, PackageOpen } from "lucide-react";
import Loader from "@/components/Loader";
import { Pagination, usePagination } from "@/components/Pagination";
import { FilterSelect, ImageField, ModalLayer, TagInput, TextField } from "@/components/editor/fields";
import { alerts } from "@/components/Alerts";
import {
  EMPTY_INVENTORY_INPUT, INVENTORY_LIMITS as L, linkHost, matchesQuery, parseInventoryInput,
  type InventoryInput, type InventoryItem,
} from "@/lib/inventory-rules";

/** Any selected value matches within a filter (OR); all filters must match (AND). */
type Filters = { type: string[]; genre: string[]; tags: string[] };
const NO_FILTERS: Filters = { type: [], genre: [], tags: [] };
const FILTER_LABELS: Record<keyof Filters, string> = { type: "Type", genre: "Genre", tags: "Tag" };

/** Distinct values (case-insensitive, first spelling wins) with counts, most used first. */
function facet(values: string[]) {
  const map = new Map<string, { label: string; count: number }>();
  for (const v of values) {
    if (!v) continue;
    const k = v.toLowerCase();
    const e = map.get(k);
    if (e) e.count++;
    else map.set(k, { label: v, count: 1 });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json as T;
}

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [editing, setEditing] = useState<InventoryItem | "new" | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      setItems((await request<{ items: InventoryItem[] }>("/api/inventory")).items);
    } catch (err) {
      setLoadError((err as Error).message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  // "/" jumps to the search box (unless you're typing somewhere).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !editing && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [editing]);

  const all = useMemo(() => items ?? [], [items]);
  const types = useMemo(() => facet(all.map((i) => i.type)), [all]);
  const genres = useMemo(() => facet(all.map((i) => i.genre)), [all]);
  const tags = useMemo(() => facet(all.flatMap((i) => i.tags)), [all]);
  const locations = useMemo(() => facet(all.map((i) => i.location)).map((f) => f.label), [all]);

  // After an edit or delete, drop selected filter values that no longer exist (they'd hide everything).
  useEffect(() => {
    const keep = (sel: string[], list: { label: string }[]) => sel.filter((v) => list.some((o) => o.label === v));
    setFilters((f) => {
      const next = { type: keep(f.type, types), genre: keep(f.genre, genres), tags: keep(f.tags, tags) };
      return JSON.stringify(next) === JSON.stringify(f) ? f : next;
    });
  }, [types, genres, tags]);

  const visible = useMemo(
    () =>
      all.filter(
        (i) =>
          (!filters.type.length || filters.type.some((t) => same(i.type, t))) &&
          (!filters.genre.length || filters.genre.some((g) => same(i.genre, g))) &&
          (!filters.tags.length || filters.tags.some((t) => i.tags.some((x) => same(x, t)))) &&
          matchesQuery(i, query)
      ),
    [all, filters, query]
  );
  const activeFilters = (Object.keys(filters) as (keyof Filters)[]).flatMap((k) => filters[k].map((v) => ({ key: k, value: v })));
  const filtering = !!query.trim() || activeFilters.length > 0;
  const setFilter = (k: keyof Filters) => (v: string[]) => setFilters((f) => ({ ...f, [k]: v }));
  const toOptions = (list: { label: string; count: number }[]) => list.map((o) => ({ value: o.label, count: o.count }));
  const pager = usePagination(visible, { pageSize: 12, resetKey: { query, filters } });
  const gridRef = useRef<HTMLDivElement>(null);
  const clearAll = () => {
    setQuery("");
    setFilters(NO_FILTERS);
  };

  async function save(input: InventoryInput, id?: string) {
    const item = id
      ? await request<InventoryItem>(`/api/inventory/${id}`, { method: "PUT", body: JSON.stringify(input) })
      : await request<InventoryItem>("/api/inventory", { method: "POST", body: JSON.stringify(input) });
    setItems((list) => [item, ...(list ?? []).filter((x) => x.id !== item.id)]);
    setEditing(null);
    alerts.success({ title: id ? "Item updated" : "Item added", text: `“${item.title}” is saved.` });
  }

  async function remove(item: InventoryItem) {
    const ok = await alerts.confirm({
      title: "Delete this item?",
      text: `“${item.title}” will be removed permanently.`,
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await request(`/api/inventory/${item.id}`, { method: "DELETE" });
      setItems((list) => (list ?? []).filter((x) => x.id !== item.id));
      alerts.success({ title: "Deleted", text: `“${item.title}” was removed.` });
    } catch (err) {
      alerts.error({ title: "Could not delete", text: (err as Error).message });
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Inventory</h1>
          <p className="page-desc">Things and sites you want to find again — what it is, what kind, and where it is.</p>
        </div>
        <div className="savebar">
          <button className="btn btn-primary" onClick={() => setEditing("new")} disabled={!items}>
            <Plus size={15} /> Add item
          </button>
        </div>
      </div>

      {loadError && (
        <div className="status error">
          Could not load: {loadError} <button className="btn btn-sm" style={{ marginLeft: 8 }} onClick={load}>Retry</button>
        </div>
      )}
      {!items && !loadError && <Loader label="Loading inventory" />}

      {items && (
        <>
          <div className="card inv-toolbar">
            <div className="inv-bar">
              <label className="inv-search">
                <Search size={17} aria-hidden />
                <input
                  ref={searchRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, place, tag or link…" aria-label="Search inventory"
                />
                {query ? (
                  <button type="button" className="btn btn-ghost btn-icon" onClick={() => setQuery("")} aria-label="Clear search"><X size={15} /></button>
                ) : (
                  <kbd aria-hidden title="Press / to search">/</kbd>
                )}
              </label>
              <div className="inv-filters" role="group" aria-label="Filters">
                <FilterSelect label="Type" icon={Shapes} options={toOptions(types)} value={filters.type} onChange={setFilter("type")} />
                <FilterSelect label="Genre" icon={Layers} options={toOptions(genres)} value={filters.genre} onChange={setFilter("genre")} />
                <FilterSelect label="Tags" icon={Tag} options={toOptions(tags)} value={filters.tags} onChange={setFilter("tags")} />
              </div>
            </div>

            {filtering && (
            <div className="inv-meta">
              {activeFilters.map(({ key, value }) => (
                <span key={`${key}:${value}`} className="tag inv-active">
                  <span className="muted">{FILTER_LABELS[key]}:</span> {value}
                  <button type="button" aria-label={`Remove filter ${FILTER_LABELS[key]} ${value}`}
                    onClick={() => setFilters((f) => ({ ...f, [key]: f[key].filter((v) => v !== value) }))}><X size={12} /></button>
                </span>
              ))}
              <button type="button" className="btn btn-ghost btn-sm inv-clear" onClick={clearAll}><X size={13} /> Clear all</button>
            </div>
            )}
          </div>

          {!all.length ? (
            <div className="card inv-empty">
              <PackageOpen size={34} aria-hidden />
              <h2 className="card-title">Nothing stored yet</h2>
              <p className="card-desc">Add a bag, a bottle, a website — anything you want to find later, and where it is.</p>
              <button className="btn btn-primary" onClick={() => setEditing("new")}><Plus size={15} /> Add your first item</button>
            </div>
          ) : !visible.length ? (
            <div className="card inv-empty">
              <Search size={30} aria-hidden />
              <h2 className="card-title">No matches</h2>
              <p className="card-desc">Nothing matches your search and filters.</p>
              <button className="btn" onClick={clearAll}><X size={14} /> Clear search & filters</button>
            </div>
          ) : (
            <>
            <div className="inv-grid" ref={gridRef}>
              {pager.pageItems.map((item, i) => (
                <article key={item.id} className="inv-card" style={{ "--i": Math.min(i, 12) } as React.CSSProperties}>
                  <div className="inv-card-top">
                    <ItemLogo item={item} />
                    <span className="inv-badges">
                      <span className="inv-type">{item.type}</span>
                      {item.genre && <span className="inv-genre">{item.genre}</span>}
                    </span>
                    <span className="inv-actions">
                      <button type="button" className="btn btn-ghost btn-icon" title="Edit" aria-label={`Edit ${item.title}`} onClick={() => setEditing(item)}><Pencil size={14} /></button>
                      <button type="button" className="btn btn-ghost btn-icon" title="Delete" aria-label={`Delete ${item.title}`} onClick={() => remove(item)}><Trash2 size={14} color="var(--danger)" /></button>
                    </span>
                  </div>
                  <h3 className="inv-title">{item.title}</h3>
                  {item.url && (
                    <a className="inv-link" href={item.url} target="_blank" rel="noopener noreferrer" title={item.url}>
                      <ExternalLink size={13} aria-hidden /> <span>{linkHost(item.url)}</span>
                    </a>
                  )}
                  {item.location && (
                    <p className="inv-location">
                      <MapPin size={15} aria-hidden />
                      <span>{item.location}</span>
                    </p>
                  )}
                  {!!item.tags.length && (
                    <div className="inv-tags">
                      {item.tags.map((t) => <span key={t} className="tag"><Tag size={11} aria-hidden /> {t}</span>)}
                    </div>
                  )}
                </article>
              ))}
            </div>
            <Pagination
              {...pager.props}
              onPageChange={(p) => {
                pager.props.onPageChange(p);
                gridRef.current?.closest(".content")?.scrollIntoView({ block: "start", behavior: "smooth" });
              }}
              label="Inventory pages"
            />
            </>
          )}
        </>
      )}

      {editing && (
        <ItemEditor
          item={editing === "new" ? null : editing}
          suggestions={{ types: types.map((t) => t.label), genres: genres.map((g) => g.label), tags: tags.map((t) => t.label), locations }}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

/** Uploaded/linked logo, or the type's first letter when there is none (or it fails to load). */
function ItemLogo({ item }: { item: InventoryItem }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [item.logoUrl]);
  if (item.logoUrl && !broken) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="inv-logo" src={item.logoUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
  }
  return <span className="inv-logo inv-logo-fallback" aria-hidden>{(item.type || item.title).charAt(0).toUpperCase()}</span>;
}

function ItemEditor({
  item, suggestions, onSave, onClose,
}: {
  item: InventoryItem | null;
  suggestions: { types: string[]; genres: string[]; tags: string[]; locations: string[] };
  onSave: (input: InventoryInput, id?: string) => Promise<void>;
  onClose: () => void;
}) {
  const initial: InventoryInput = item
    ? { title: item.title, type: item.type, genre: item.genre, location: item.location, tags: item.tags, url: item.url, logoUrl: item.logoUrl }
    : EMPTY_INVENTORY_INPUT;
  const [form, setForm] = useState<InventoryInput>(initial);
  const [busy, setBusy] = useState(false);
  const titleId = useId();
  const set = (patch: Partial<InventoryInput>) => setForm((f) => ({ ...f, ...patch }));
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  const close = async () => {
    if (busy) return;
    if (dirty) {
      const ok = await alerts.confirm({
        title: "Discard changes?",
        text: "What you typed for this item will be lost.",
        confirmText: "Discard",
        cancelText: "Keep editing",
        danger: true,
      });
      if (!ok) return;
    }
    onClose();
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseInventoryInput(form); // same rules as the server
    if (!parsed.ok) return alerts.warning({ title: "Check the form", text: parsed.error });
    setBusy(true);
    try {
      await onSave(parsed.value, item?.id);
    } catch (err) {
      alerts.error({ title: "Could not save", text: (err as Error).message });
      setBusy(false);
    }
  }

  return (
    <ModalLayer onClose={close} labelledBy={titleId}>
      <form onSubmit={submit} style={{ display: "contents" }}>
        <div className="modal-head">
          <h2 id={titleId} className="card-title" style={{ flex: 1, margin: 0 }}>{item ? "Edit item" : "Add item"}</h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={close} aria-label="Close"><X size={16} /></button>
        </div>
        <div className="modal-body">
          <div className="grid grid-2">
            <TextField className="span-2" label="Title" hint="required" value={form.title} onChange={(v) => set({ title: v })}
              placeholder="e.g. Black leather wallet, Netflix" maxLength={L.title} required autoFocus />
            <TextField label="Type" hint="required" value={form.type} onChange={(v) => set({ type: v })}
              placeholder="e.g. Wallet, Bag, Website" suggestions={suggestions.types} maxLength={L.type} required />
            <TextField label="Genre / category" value={form.genre} onChange={(v) => set({ genre: v })}
              placeholder="e.g. Movie, E-commerce, Travel" suggestions={suggestions.genres} maxLength={L.genre} />
            <TextField className="span-2" label="Link" hint="optional" value={form.url} onChange={(v) => set({ url: v })}
              placeholder="e.g. https://example.com" maxLength={L.url} mono />
            <TextField className="span-2" label="Location" hint="where you keep it" value={form.location} onChange={(v) => set({ location: v })}
              placeholder="e.g. Bedroom wardrobe, top shelf, left box" suggestions={suggestions.locations} maxLength={L.location} />
            <div className="span-2">
              <ImageField label="Logo" hint="optional · square works best" value={form.logoUrl} onChange={(v) => set({ logoUrl: v })}
                fallbackNote="No logo" clearLabel="Remove logo" small />
            </div>
            <div className="span-2">
              <TagInput label="Tags" hint={`${form.tags.length}/${L.tags}`} values={form.tags} onChange={(v) => set({ tags: v })}
                suggestions={suggestions.tags} maxTags={L.tags} maxLength={L.tag} />
            </div>
          </div>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={close} disabled={busy}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy || !dirty}>
            {busy ? <span className="loader-ring loader-ring-sm" aria-hidden /> : null} {busy ? "Saving" : item ? "Save changes" : "Add item"}
          </button>
        </div>
      </form>
    </ModalLayer>
  );
}
