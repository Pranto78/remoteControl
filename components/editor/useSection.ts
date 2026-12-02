"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Content, SectionKey } from "@/lib/content/types";
import { alerts } from "@/components/Alerts";

// ---------------------------------------------------------------------------
// In-memory cache shared by every page (lives until the browser tab reloads).
// Revisiting a page shows its content instantly — including unsaved edits —
// and quietly refreshes from the server in the background.
// ---------------------------------------------------------------------------
type Entry = {
  data: unknown;      // current (possibly unsaved) value
  saved: string;      // JSON of the last saved/loaded value
  defaults: unknown;
  customized: boolean;
};
const cache = new Map<SectionKey, Entry>();
const inflight = new Map<SectionKey, Promise<Entry>>();

async function fetchSection(key: SectionKey): Promise<Entry> {
  const pending = inflight.get(key);
  if (pending) return pending;
  const p = (async () => {
    const res = await fetch(`/api/content/${key}`, { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || `Failed (${res.status})`);
    return { data: json.data, saved: JSON.stringify(json.data), defaults: json.defaults, customized: json.customized };
  })().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

/** Loads one section (DB value merged over defaults), tracks edits, saves / resets. */
export function useSection<K extends SectionKey>(key: K) {
  const cached = cache.get(key);
  const [data, setDataState] = useState<Content[K] | null>((cached?.data as Content[K]) ?? null);
  const [defaults, setDefaults] = useState<Content[K] | null>((cached?.defaults as Content[K]) ?? null);
  const [saved, setSaved] = useState(cached?.saved ?? "");
  const [customized, setCustomized] = useState(cached?.customized ?? false);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");

  const apply = useCallback(
    (e: Entry) => {
      cache.set(key, e);
      setDataState(e.data as Content[K]);
      setDefaults(e.defaults as Content[K]);
      setSaved(e.saved);
      setCustomized(e.customized);
    },
    [key]
  );

  /** Edits go to the cache too, so they survive switching pages. */
  const setData = useCallback(
    (next: Content[K]) => {
      const e = cache.get(key);
      if (e) cache.set(key, { ...e, data: next });
      setDataState(next);
    },
    [key]
  );

  const load = useCallback(
    async (opts?: { background?: boolean }) => {
      if (!opts?.background) setLoadError("");
      try {
        const fresh = await fetchSection(key);
        const current = cache.get(key);
        const hasUnsaved = current && JSON.stringify(current.data) !== current.saved;
        // Never overwrite unsaved edits with a background refresh.
        if (opts?.background && hasUnsaved) {
          cache.set(key, { ...current!, saved: fresh.saved, defaults: fresh.defaults, customized: fresh.customized });
          setSaved(fresh.saved);
          setDefaults(fresh.defaults as Content[K]);
          setCustomized(fresh.customized);
          return;
        }
        apply(fresh);
      } catch (err) {
        if (!opts?.background) setLoadError((err as Error).message);
      }
    },
    [key, apply]
  );

  useEffect(() => {
    load({ background: cache.has(key) });
  }, [key, load]);

  const dirty = useMemo(() => data !== null && JSON.stringify(data) !== saved, [data, saved]);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const announce = (json: { revalidated?: boolean; revalidateError?: string }, what: string) =>
    json.revalidated
      ? alerts.success({ title: what, text: "The portfolio is updated." })
      : alerts.warning({
          title: `${what}, but the portfolio wasn't refreshed`,
          text: `${json.revalidateError || "The portfolio didn't respond"}. It will update within 5 minutes.`,
        });

  const save = useCallback(async () => {
    if (data === null) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/content/${key}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Save failed (${res.status})`);
      apply({ data: json.data, saved: JSON.stringify(json.data), defaults, customized: true });
      announce(json, "Saved");
    } catch (err) {
      alerts.error({ title: "Could not save", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }, [data, key, defaults, apply]);

  const discard = useCallback(() => {
    if (saved) setData(JSON.parse(saved));
  }, [saved, setData]);

  /** Removes the saved override → the portfolio shows the original hardcoded content again. */
  const resetToOriginal = useCallback(async () => {
    const ok = await alerts.confirm({
      title: "Reset to original?",
      text: "This section goes back to the content in the code. Your saved changes for it will be removed.",
      confirmText: "Reset",
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/content/${key}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Reset failed");
      cache.delete(key);
      await load();
      announce(json, "Reset to original");
    } catch (err) {
      alerts.error({ title: "Could not reset", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }, [key, load]);

  return { data, setData, defaults, dirty, busy, loadError, customized, save, discard, resetToOriginal, reload: load };
}

/** Read-only access to another section (e.g. skills inside the Projects editor), using the same cache. */
export function useSectionData<K extends SectionKey>(key: K) {
  const [data, setData] = useState<Content[K] | null>((cache.get(key)?.data as Content[K]) ?? null);
  useEffect(() => {
    let alive = true;
    fetchSection(key)
      .then((fresh) => {
        if (!alive) return;
        const current = cache.get(key);
        const hasUnsaved = current && JSON.stringify(current.data) !== current.saved;
        if (!hasUnsaved) cache.set(key, fresh);
        // Show what's saved, not someone's half-finished edits on another page.
        setData((hasUnsaved ? JSON.parse(current!.saved) : fresh.data) as Content[K]);
      })
      .catch(() => alive && setData((d) => d));
    return () => {
      alive = false;
    };
  }, [key]);
  return data;
}
