import {
  LayoutDashboard, Image as ImageIcon, Palette, UserRound, Type, Layers, Briefcase,
  FolderGit2, GraduationCap, Bot,
} from "lucide-react";

// Sidebar + dashboard tiles.
export const NAV = [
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
];
