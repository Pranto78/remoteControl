import type { Metadata } from "next";
import "./globals.css";
import { getPanelSettings } from "@/lib/panel";
import { AlertHost } from "@/components/Alerts";
import { PANEL_DEFAULT_NAME, PANEL_DEFAULT_TAGLINE, logoSrc, panelCss } from "@/lib/panel-css";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getPanelSettings();
  const icon = logoSrc(p.logoUrl);
  return {
    title: `${p.name || PANEL_DEFAULT_NAME} — ${p.tagline || PANEL_DEFAULT_TAGLINE}`,
    description: "Private admin for the portfolio.",
    robots: { index: false, follow: false },
    ...(icon ? { icons: { icon } } : {}),
  };
}

// Runs before paint so the saved theme and pinned menu never flash.
const BOOT = `try{var d=document.documentElement,t=localStorage.getItem("rc-theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";d.dataset.theme=t;if(localStorage.getItem("rc-rail")==="pin")d.dataset.rail="pin"}catch(e){document.documentElement.dataset.theme="dark"}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Custom panel colors (Panel appearance). Only validated #rrggbb values reach this CSS.
  const css = panelCss((await getPanelSettings()).colors);
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap"
          rel="stylesheet"
        />
        {css && <style id="panel-theme" dangerouslySetInnerHTML={{ __html: css }} />}
      </head>
      <body>
        {children}
        <AlertHost />
      </body>
    </html>
  );
}
