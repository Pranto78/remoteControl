import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "remoteControl — Portfolio admin",
  description: "Private admin for the portfolio.",
  robots: { index: false, follow: false },
};

// Runs before paint so the saved theme and pinned menu never flash.
const BOOT = `try{var d=document.documentElement,t=localStorage.getItem("rc-theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";d.dataset.theme=t;if(localStorage.getItem("rc-rail")==="pin")d.dataset.rail="pin"}catch(e){document.documentElement.dataset.theme="dark"}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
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
      </head>
      <body>{children}</body>
    </html>
  );
}
