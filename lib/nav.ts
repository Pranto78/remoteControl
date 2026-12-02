import {
  LayoutDashboard, Image as ImageIcon, Palette, UserRound, Type, Layers, Briefcase,
  FolderGit2, GraduationCap, Bot, Package, Shapes, type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };
/** `collapsible` groups render as an expandable sidebar link (with `icon`) whose items branch below it as a tree. */
export type NavGroup = { group: string; items: NavItem[]; collapsible?: boolean; icon?: LucideIcon };

// Sidebar + dashboard tiles (the dashboard only shows portfolio sections).
export const NAV: NavGroup[] = [
  { group: "Overview", items: [{ href: "/", label: "Dashboard", icon: LayoutDashboard }] },
  {
    group: "Look & feel",
    items: [
      { href: "/branding", label: "Branding & images", icon: ImageIcon },
      { href: "/theme", label: "Theme colors", icon: Palette },
    ],
  },
  {
    group: "Content",
    items: [
      { href: "/profile", label: "Profile & hobbies", icon: UserRound },
      { href: "/text", label: "Section texts", icon: Type },
      { href: "/skills", label: "Skills", icon: Layers },
      { href: "/projects", label: "Office projects", icon: Briefcase },
      { href: "/personal", label: "Personal projects", icon: FolderGit2 },
      { href: "/education", label: "Education & certs", icon: GraduationCap },
    ],
  },
  { group: "AI", items: [{ href: "/ai", label: "AI brain", icon: Bot }] },
  { group: "Others", collapsible: true, icon: Shapes, items: [{ href: "/inventory", label: "Inventory", icon: Package }] },
];
