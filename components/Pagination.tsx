"use client";
// =========================================================================
// PAGINATION — reusable pager for any list.
//
//   const pager = usePagination(items, { pageSize: 12, resetKey: query });
//   pager.pageItems.map(...)
//   <Pagination {...pager.props} label="Inventory pages" />
//
// Shows nothing when everything fits on one page.
// =========================================================================
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Page numbers with gaps: 1 … 4 5 6 … 20 (always first, last, and `siblings` around the current). */
export function pageRange(current: number, count: number, siblings = 1): (number | "gap")[] {
  const keep = new Set([1, count]);
  for (let p = current - siblings; p <= current + siblings; p++) if (p >= 1 && p <= count) keep.add(p);
  // Don't hide a single page behind "…" — show it instead.
  if (keep.has(3) && !keep.has(2)) keep.add(2);
  if (keep.has(count - 2) && !keep.has(count - 1)) keep.add(count - 1);
  const pages = [...keep].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  pages.forEach((p, i) => {
    if (i && p - pages[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export type PaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  /** Accessible name for the <nav>, e.g. "Inventory pages". */
  label?: string;
  /** Noun for the range text: "Showing 13–24 of 40 items". */
  noun?: string;
};

export function Pagination({
  page, pageSize, total, onPageChange, onPageSizeChange, pageSizeOptions = [12, 24, 48], label = "Pages", noun = "items",
}: PaginationProps) {
  const count = Math.max(1, Math.ceil(total / pageSize));
  if (total <= Math.min(pageSize, ...pageSizeOptions)) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <nav className="pager" aria-label={label}>
      <span className="pager-range" aria-live="polite">
        Showing <b>{from}–{to}</b> of <b>{total}</b> {noun}
      </span>

      <div className="pager-pages">
        <button type="button" className="pager-btn pager-step" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
          <ChevronLeft size={16} aria-hidden /> <span className="pager-step-label">Prev</span>
        </button>
        {pageRange(page, count).map((p, i) =>
          p === "gap" ? (
            <span key={`gap-${i}`} className="pager-gap" aria-hidden>…</span>
          ) : (
            <button
              key={p}
              type="button"
              className={`pager-btn ${p === page ? "on" : ""}`}
              onClick={() => onPageChange(p)}
              aria-label={`Page ${p}`}
              aria-current={p === page ? "page" : undefined}
            >
              {p}
            </button>
          )
        )}
        <button type="button" className="pager-btn pager-step" onClick={() => onPageChange(page + 1)} disabled={page >= count} aria-label="Next page">
          <span className="pager-step-label">Next</span> <ChevronRight size={16} aria-hidden />
        </button>
      </div>

      {onPageSizeChange && (
        <label className="pager-size">
          <span>Per page</span>
          <select className="select" value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))}>
            {pageSizeOptions.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      )}
    </nav>
  );
}

/**
 * Client-side paging state for a list. Goes back to page 1 when `resetKey` changes
 * (new search / filters) and stays in range when items are removed.
 */
export function usePagination<T>(items: T[], { pageSize: initialSize = 12, resetKey }: { pageSize?: number; resetKey?: unknown } = {}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialSize);
  const count = Math.max(1, Math.ceil(items.length / pageSize));
  const key = JSON.stringify(resetKey ?? null);

  useEffect(() => setPage(1), [key, pageSize]);
  useEffect(() => {
    if (page > count) setPage(count);
  }, [page, count]);

  const current = Math.min(page, count);
  const pageItems = useMemo(() => items.slice((current - 1) * pageSize, current * pageSize), [items, current, pageSize]);

  return {
    pageItems,
    props: {
      page: current,
      pageSize,
      total: items.length,
      onPageChange: (p: number) => setPage(Math.min(Math.max(1, p), count)),
      onPageSizeChange: setPageSize,
    } satisfies PaginationProps,
  };
}
