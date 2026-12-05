import type { Metadata, Viewport } from "next";
import { Asta_Sans } from "next/font/google";
import "./globals.css";

// served from this site; the Latin part comes with the page, Hangul arrives in the pieces the text needs
const asta = Asta_Sans({ subsets: ["latin"], weight: "variable", display: "swap", variable: "--font-asta", adjustFontFallback: false });

export const metadata: Metadata = {
  title: "UJR",
  description: "UJR 합주 일정",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#EFEEEB",
};

// ask for the schedule while the scripts are still on their way (picked up by fetchState in ui.tsx)
const EARLY = `window.__state=fetch("/api/state",{cache:"no-store"}).then(function(r){return r.ok?r.text():null},function(){return null})`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`h-full antialiased ${asta.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY }} />
      </head>
      <body className="h-full">{children}</body>
    </html>
  );
}
