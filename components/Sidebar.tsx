"use client";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, ExternalLink, ChevronRight, ChevronDown } from "lucide-react";
import { NAV, type NavItem } from "@/lib/nav";

type Brand = { name: string; tagline: string; logo: string | null };

const GROUP_KEY = (group: string) => `rc-nav-${group.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

function NavLinks({ items, path }: { items: NavItem[]; path: string }) {
  return items.map(({ href, label, icon: Icon }) => {
    const active = path === href;
    return (
      <Link key={href} href={href} title={label} className={`nav-link ${active ? "active" : ""}`} aria-current={active ? "page" : undefined}>
        <Icon size={20} strokeWidth={1.8} /> <span className="lbl">{label}</span>
      </Link>
    );
  });
}

/**
 * Expandable group: a link-sized button that slides its links open as a tree below it.
 * Open state is remembered. While closed, it carries the highlight for an active child.
 */
function CollapsibleGroup({
  group, icon: Icon, items, path, onChange,
}: {
  group: string; icon?: NavItem["icon"]; items: NavItem[]; path: string; onChange: () => void;
}) {
  const containsActive = items.some((i) => i.href === path);
  const [open, setOpen] = useState(containsActive);
  const id = useId();

  useEffect(() => {
    try {
      if (localStorage.getItem(GROUP_KEY(group)) === "open") setOpen(true);
    } catch {}
  }, [group]);
  // Navigating into the group always reveals the active link.
  useEffect(() => {
    if (containsActive) setOpen(true);
  }, [containsActive]);
  useLayoutEffect(onChange, [open, onChange]);

  function toggle() {
    const next = !open;
    setOpen(next);
    try {
      localStorage.setItem(GROUP_KEY(group), next ? "open" : "");
    } catch {}
  }

  return (
    <>
      <button
        type="button"
        className={`nav-link nav-parent ${containsActive && !open ? "active" : ""}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={toggle}
        title={group}
      >
        {Icon && <Icon size={20} strokeWidth={1.8} />} <span className="lbl">{group}</span>
        <ChevronDown size={16} className="lbl nav-parent-chev" aria-hidden />
      </button>
      <div id={id} className={`nav-sub ${open ? "open" : ""}`} onTransitionEnd={(e) => e.target === e.currentTarget && onChange()}>
        <div className="nav-sub-inner">
          <NavLinks items={items} path={path} />
        </div>
      </div>
    </>
  );
}

/** Floating rail: collapses to icons, expands on hover / focus, can be pinned open. */
export default function Sidebar({ portfolioUrl, brand }: { portfolioUrl: string | null; brand: Brand }) {
  const path = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const indRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    setPinned(document.documentElement.dataset.rail === "pin");
  }, []);

  // Slide the highlight to the active link.
  const place = useCallback(() => {
    const nav = navRef.current;
    const ind = indRef.current;
    if (!nav || !ind) return;
    // First match wins: a closed group's button (marked active) comes before its hidden child.
    const el = nav.querySelector<HTMLElement>(".nav-link.active");
    if (!el || el.closest(".nav-sub:not(.open)")) {
      ind.style.opacity = "0";
      return;
    }
    ind.style.opacity = "1";
    ind.classList.toggle("nested", !!el.closest(".nav-sub")); // indented like the tree
    ind.style.height = `${el.offsetHeight}px`;
    ind.style.transform = `translateY(${el.offsetTop}px)`;
  }, []);

  useLayoutEffect(place, [path, place]);
  useEffect(() => {
    addEventListener("resize", place);
    document.fonts?.ready.then(place);
    return () => removeEventListener("resize", place);
  }, [place]);

  // Keep the active link visible in the bottom bar on phones.
  useEffect(() => {
    navRef.current?.querySelector(".nav-link.active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [path]);

  function togglePin() {
    const next = !pinned;
    setPinned(next);
    const root = document.documentElement;
    if (next) root.dataset.rail = "pin";
    else delete root.dataset.rail;
    try {
      localStorage.setItem("rc-rail", next ? "pin" : "");
    } catch {}
  }

  return (
    <aside className={`rail ${pinned ? "pin" : ""}`} aria-label="Main navigation">
      <div className="rail-logo">
        {brand.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="logo-img" src={brand.logo} alt="" />
        ) : (
          <b className="logo-orb" aria-hidden />
        )}
        <span className="lbl">
          {brand.name}
          <small>{brand.tagline}</small>
        </span>
      </div>

      <nav className="rail-items" ref={navRef}>
        <div className="rail-ind" ref={indRef} aria-hidden />
        {NAV.map((g) => (
          <div key={g.group} style={{ display: "contents" }}>
            {g.collapsible ? (
              <CollapsibleGroup group={g.group} icon={g.icon} items={g.items} path={path} onChange={place} />
            ) : (
              <>
                <div className="nav-group"><span className="lbl">{g.group}</span></div>
                <NavLinks items={g.items} path={path} />
              </>
            )}
          </div>
        ))}
      </nav>

      <div className="rail-foot">
        {portfolioUrl && (
          <a className="nav-link" href={portfolioUrl} target="_blank" rel="noreferrer" title="Open portfolio">
            <ExternalLink size={20} strokeWidth={1.8} /> <span className="lbl">Open portfolio</span>
          </a>
        )}
        <form action="/api/auth/logout" method="post" className="rail-form">
          <button className="nav-link" title="Log out">
            <LogOut size={20} strokeWidth={1.8} /> <span className="lbl">Log out</span>
          </button>
        </form>
        <button type="button" className="nav-link pin-btn" onClick={togglePin} aria-pressed={pinned} title={pinned ? "Let menu collapse" : "Keep menu open"}>
          <ChevronRight size={20} strokeWidth={1.8} /> <span className="lbl">{pinned ? "Collapse menu" : "Keep menu open"}</span>
        </button>
      </div>
    </aside>
  );
}
