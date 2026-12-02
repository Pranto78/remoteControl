"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown, KeyRound, LogOut, Palette, UserRound } from "lucide-react";

export function initials(name: string, email: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return email.slice(0, 1).toUpperCase();
}

/** Avatar button in the top bar → Profile, Change password, Panel appearance, Log out. */
export default function UserMenu({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const search = useSearchParams();

  useEffect(() => setOpen(false), [path, search]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    addEventListener("pointerdown", onDown);
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("pointerdown", onDown);
      removeEventListener("keydown", onKey);
    };
  }, [open]);

  const label = name || email.split("@")[0];
  const items = [
    { href: "/settings?tab=profile", label: "Profile", icon: UserRound },
    { href: "/settings?tab=password", label: "Change password", icon: KeyRound },
    { href: "/settings?tab=appearance", label: "Panel appearance", icon: Palette },
  ];

  return (
    <div className="user" ref={wrap}>
      <button
        type="button"
        className={`user-btn ${open ? "open" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <span className="avatar" aria-hidden>{initials(name, email)}</span>
        <span className="user-name">{label}</span>
        <ChevronDown size={15} className="user-chev" aria-hidden />
      </button>
      {open && (
        <div className="user-menu" role="menu">
          <div className="user-head">
            <span className="avatar avatar-lg" aria-hidden>{initials(name, email)}</span>
            <span className="user-id">
              <b>{label}</b>
              <small>{email}</small>
            </span>
          </div>
          <div className="user-sep" />
          {items.map(({ href, label: l, icon: Icon }) => (
            <Link key={href} href={href} role="menuitem" className="user-item" onClick={() => setOpen(false)}>
              <Icon size={16} /> {l}
            </Link>
          ))}
          <div className="user-sep" />
          <form action="/api/auth/logout" method="post">
            <button role="menuitem" className="user-item danger">
              <LogOut size={16} /> Log out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
