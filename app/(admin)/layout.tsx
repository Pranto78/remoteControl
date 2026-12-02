import { redirect } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import ThemeToggle from "@/components/ThemeToggle";
import { getSession } from "@/lib/session";
import { getDbName, getEnvName, getPortfolioUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const env = getEnvName();
  const portfolioUrl = getPortfolioUrl();

  return (
    <div className="shell">
      <Sidebar portfolioUrl={portfolioUrl} />
      <div className="main">
        <div className="topbar">
          <span className={`env-badge ${env}`} title={`Database: ${getDbName()}`}>
            <span className="env-dot" /> {env === "live" ? "Live" : "Local"}
          </span>
          <span className="spacer" />
          <span className="topbar-user" title={session.email}>
            <span className="avatar" aria-hidden>{session.email.slice(0, 1).toUpperCase()}</span>
            <span className="topbar-meta">{session.email}</span>
          </span>
          <ThemeToggle />
        </div>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
