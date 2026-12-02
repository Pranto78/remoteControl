"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, ExternalLink, ChevronRight } from "lucide-react";
import { NAV } from "@/lib/nav";

type Brand = { name: string; tagline: string; logo: string | null };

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
    const el = nav.querySelector<HTMLElement>(".nav-link.active");
    if (!el) {
      ind.style.opacity = "0";
      return;
    }
    ind.style.opacity = "1";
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
            <div className="nav-group"><span className="lbl">{g.group}</span></div>
            {g.items.map(({ href, label, icon: Icon }) => {
              const active = path === href;
              return (
                <Link
                  key={href}
                  href={href}
                  title={label}
                  className={`nav-link ${active ? "active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon size={20} strokeWidth={1.8} /> <span className="lbl">{label}</span>
                </Link>
              );
            })}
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
