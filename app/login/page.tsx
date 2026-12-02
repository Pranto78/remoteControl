import LoginForm from "./LoginForm";
import { getPanelSettings } from "@/lib/panel";
import { PANEL_DEFAULT_NAME, PANEL_DEFAULT_TAGLINE, logoSrc } from "@/lib/panel-css";

export const dynamic = "force-dynamic";

// Server wrapper so the login screen shows the panel's own name and logo.
export default async function LoginPage() {
  const p = await getPanelSettings();
  return (
    <LoginForm brand={{ name: p.name || PANEL_DEFAULT_NAME, tagline: p.tagline || PANEL_DEFAULT_TAGLINE, logo: logoSrc(p.logoUrl) }} />
  );
}
