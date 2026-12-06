import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Asta Sans (SIL OFL, licence in app/fonts), cut down with pyftsubset to Latin and the 2,350 everyday Hangul syllables.
// It is one file that arrives with the page, so text never changes font after it has been shown.
const asta = localFont({ src: "./fonts/AstaSans-KR.woff2", weight: "300 800", display: "swap", variable: "--font-asta", adjustFontFallback: false });

export const metadata: Metadata = {
  title: "UJR",
  description: "UJR 합주 일정",
  // the band's own page, with members' names on it: kept out of search results
  robots: { index: false, follow: false },
  appleWebApp: { title: "UJR", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#EFEEEB",
  // the raised and sunken look is drawn in light colours: a browser's automatic dark theme would turn it inside out
  colorScheme: "only light",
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
