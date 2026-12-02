"use client";
// =========================================================================
// ALERTS — one popup system for the whole panel (SweetAlert-style).
//
//   alerts.success("Saved", "The portfolio is updated.")   // closes itself
//   alerts.error("Could not save", err.message)            // needs OK
//   alerts.warning(...) / alerts.info(...)                 // needs OK
//   if (await alerts.confirm({ title: "Delete?", danger: true })) { … }
//
// <AlertHost /> is mounted once in app/layout.tsx. Alerts queue and show one
// at a time, above everything (including modals). Esc / backdrop = cancel.
// =========================================================================
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Kind = "success" | "error" | "warning" | "info" | "question";
type Request = {
  id: number;
  kind: Kind;
  title: string;
  text?: ReactNode;
  confirmText: string;
  cancelText?: string;
  danger?: boolean;
  /** ms before it closes by itself (pauses while hovered). */
  timer?: number;
  resolve: (ok: boolean) => void;
};
type Options = { title: string; text?: ReactNode };
type ConfirmOptions = Options & { confirmText?: string; cancelText?: string; danger?: boolean };

// ---- tiny external store (works from anywhere, no provider needed) ----
let queue: Request[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const current = () => queue[0] ?? null;

function push(r: Omit<Request, "id" | "resolve">): Promise<boolean> {
  return new Promise((resolve) => {
    queue = [...queue, { ...r, id: nextId++, resolve }];
    emit();
  });
}
function settle(id: number, ok: boolean) {
  const r = queue.find((x) => x.id === id);
  if (!r) return;
  queue = queue.filter((x) => x.id !== id);
  emit();
  r.resolve(ok);
}

export const alerts = {
  success: ({ title, text }: Options) => push({ kind: "success", title, text, confirmText: "OK", timer: 2400 }),
  error: ({ title, text }: Options) => push({ kind: "error", title, text, confirmText: "OK" }),
  warning: ({ title, text }: Options) => push({ kind: "warning", title, text, confirmText: "OK" }),
  info: ({ title, text }: Options) => push({ kind: "info", title, text, confirmText: "OK" }),
  confirm: ({ title, text, confirmText = "Yes", cancelText = "Cancel", danger }: ConfirmOptions) =>
    push({ kind: danger ? "warning" : "question", title, text, confirmText, cancelText, danger }),
};

// ---- animated icons ----
function Icon({ kind }: { kind: Kind }) {
  return (
    <div className={`swal-icon ${kind}`} aria-hidden>
      <svg viewBox="0 0 52 52">
        <circle className="swal-ring" cx="26" cy="26" r="24" />
        {kind === "success" && <path className="swal-mark" d="M15 27 l7.5 7.5 L37.5 19" />}
        {kind === "error" && <path className="swal-mark" d="M18 18 L34 34 M34 18 L18 34" />}
        {kind === "warning" && <path className="swal-mark" d="M26 14 V30 M26 37 v0.5" />}
        {kind === "info" && <path className="swal-mark" d="M26 15 v0.5 M26 23 V38" />}
        {kind === "question" && <path className="swal-mark" d="M20 20.5 a6 6 0 1 1 8.5 5.5 c-1.8 0.9 -2.5 2 -2.5 4 M26 37 v0.5" />}
      </svg>
    </div>
  );
}

export function AlertHost() {
  const req = useSyncExternalStore(subscribe, current, () => null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || !req) return null;
  return createPortal(<Popup key={req.id} req={req} />, document.body);
}

function Popup({ req }: { req: Request }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const okRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const textId = useId();
  const isConfirm = req.cancelText !== undefined;
  const close = (ok: boolean) => settle(req.id, ok);

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    // Safer default for destructive confirms: focus Cancel.
    (req.danger ? cancelRef.current : okRef.current)?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Capture phase on window: runs before modals' own Esc handlers and stops them.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        settle(req.id, false);
      } else if (e.key === "Tab") {
        const f = [...(boxRef.current?.querySelectorAll<HTMLElement>("button") ?? [])];
        if (!f.length) return;
        const i = f.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        e.stopPropagation();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    };
    addEventListener("keydown", onKey, true);
    return () => {
      removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
      back?.focus?.();
    };
  }, [req.id, req.danger]);

  return (
    <div className="swal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close(false)}>
      <div
        ref={boxRef}
        className={`swal ${req.kind}`}
        role={isConfirm || req.kind === "error" ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={req.text ? textId : undefined}
      >
        <Icon kind={req.kind} />
        <h2 id={titleId} className="swal-title">{req.title}</h2>
        {req.text && <div id={textId} className="swal-text">{req.text}</div>}
        <div className="swal-actions">
          {isConfirm && (
            <button ref={cancelRef} type="button" className="btn btn-lg" onClick={() => close(false)}>{req.cancelText}</button>
          )}
          <button ref={okRef} type="button" className={`btn btn-lg ${req.danger ? "btn-danger-solid" : "btn-primary"}`} onClick={() => close(true)}>
            {req.confirmText}
          </button>
        </div>
        {req.timer && (
          <div className="swal-timer" aria-hidden>
            <i style={{ "--t": `${req.timer}ms` } as React.CSSProperties} onAnimationEnd={() => close(true)} />
          </div>
        )}
      </div>
    </div>
  );
}
