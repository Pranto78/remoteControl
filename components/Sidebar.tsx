"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SlidersHorizontal, LogOut, ExternalLink } from "lucide-react";
import { NAV } from "@/lib/nav";

export default function Sidebar({ portfolioUrl }: { portfolioUrl: string | null }) {
  const path = usePathname();
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><SlidersHorizontal size={17} /></div>
        <div>
          <div className="brand-name">remoteControl</div>
          <div className="brand-sub">Portfolio admin</div>
        </div>
      </div>
      {NAV.map((g) => (
        <div key={g.group} style={{ display: "contents" }}>
          <div className="nav-group">{g.group}</div>
          {g.items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={`nav-link ${path === href ? "active" : ""}`}>
              <Icon size={16} /> {label}
            </Link>
          ))}
        </div>
      ))}
      <div className="sidebar-foot">
        {portfolioUrl && (
          <a className="nav-link" href={portfolioUrl} target="_blank" rel="noreferrer">
            <ExternalLink size={16} /> Open portfolio
          </a>
        )}
        <form action="/api/auth/logout" method="post">
          <button className="nav-link btn-ghost" style={{ width: "100%", border: 0, background: "none", cursor: "pointer" }}>
            <LogOut size={16} /> Log out
          </button>
        </form>
      </div>
    </aside>
  );
}
