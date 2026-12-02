import { redirect } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import ThemeToggle from "@/components/ThemeToggle";
import UserMenu from "@/components/UserMenu";
import { getSession } from "@/lib/session";
import { getAdminProfile } from "@/lib/auth";
import { getPanelSettings } from "@/lib/panel";
import { PANEL_DEFAULT_NAME, PANEL_DEFAULT_TAGLINE, logoSrc } from "@/lib/panel-css";
import { getDbName, getEnvName, getPortfolioUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const env = getEnvName();
  const portfolioUrl = getPortfolioUrl();
  const panel = await getPanelSettings();
  let name = "";
  try {
    name = (await getAdminProfile(session.email)).name;
  } catch {
    name = "";
  }

  return (
    <div className="shell">
      <Sidebar
        portfolioUrl={portfolioUrl}
        brand={{ name: panel.name || PANEL_DEFAULT_NAME, tagline: panel.tagline || PANEL_DEFAULT_TAGLINE, logo: logoSrc(panel.logoUrl) }}
      />
      <div className="main">
        <div className="topbar">
          <span className={`env-badge ${env}`} title={`Database: ${getDbName()}`}>
            <span className="env-dot" /> {env === "live" ? "Live" : "Local"}
          </span>
          <span className="spacer" />
          <UserMenu name={name} email={session.email} />
          <ThemeToggle />
        </div>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
