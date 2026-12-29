import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { connection } from "next/server";
import { env } from "@/lib/env";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: { default: "Climbing the Ranks", template: "%s | Climbing the Ranks" },
  description:
    "A story-driven football career RPG where your decisions and dice rolls shape your life.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Opts every page into per-request rendering so the nonce-based CSP in
  // `src/proxy.ts` can be applied. See docs/DECISIONS.md before changing this.
  // Files have a hash-based one instead (`scripts/site/csp.mjs`).
  if (!env.NEXT_PUBLIC_STATIC) await connection();

  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
