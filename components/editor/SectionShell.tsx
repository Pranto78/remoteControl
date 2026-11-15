"use client";
import type { ReactNode } from "react";
import { Save, Undo2, RotateCcw } from "lucide-react";
import type { Content, SectionKey } from "@/lib/content/types";
import { useSection } from "./useSection";
import Loader from "@/components/Loader";

type Ctx<K extends SectionKey> = {
  data: Content[K];
  set: (next: Content[K]) => void;
  update: (patch: Partial<Content[K]>) => void;
};

/** Page frame for one section: title, Save / Discard / Reset, status, loading and errors. */
export default function SectionShell<K extends SectionKey>({
  section,
  title,
  description,
  children,
}: {
  section: K;
  title: string;
  description: ReactNode;
  children: (ctx: Ctx<K>) => ReactNode;
}) {
  const s = useSection(section);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">{title}</h1>
          <div className="page-desc">{description}</div>
        </div>
        <div className="savebar">
          {s.customized && (
            <button className="btn btn-ghost btn-sm" onClick={s.resetToOriginal} disabled={s.busy} title="Use the original hardcoded content">
              <RotateCcw size={14} /> Reset to original
            </button>
          )}
          <button className="btn" onClick={s.discard} disabled={!s.dirty || s.busy}>
            <Undo2 size={15} /> Discard
          </button>
          <button className="btn btn-primary" onClick={s.save} disabled={!s.dirty || s.busy}>
            {s.busy ? <span className="loader-ring loader-ring-sm" aria-hidden /> : <Save size={15} />} {s.busy ? "Saving" : s.dirty ? "Save & publish" : "Saved"}
          </button>
        </div>
      </div>

      {s.status && <div className={`status ${s.status.kind}`}>{s.status.msg}</div>}
      {s.loadError && (
        <div className="status error">
          Could not load: {s.loadError} <button className="btn btn-sm" style={{ marginLeft: 8 }} onClick={() => s.reload()}>Retry</button>
        </div>
      )}
      {!s.data && !s.loadError && <Loader label={`Loading ${title.toLowerCase()}`} />}

      {s.data &&
        children({
          data: s.data,
          set: (next) => s.setData(next),
          update: (patch) => s.setData({ ...(s.data as object), ...patch } as Content[K]),
        })}
    </>
  );
}
