import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Asta Sans (SIL OFL, licence in app/fonts), cut down with pyftsubset to Latin and the 2,350 everyday Hangul syllables.
// It is one file that arrives with the page, so text never changes font after it has been shown.
const asta = localFont({ src: "./fonts/AstaSans-KR.woff2", weight: "300 800", display: "swap", variable: "--font-asta", adjustFontFallback: false });

export const metadata: Metadata = {
  // the list of bands; a band's own page has the band's name (app/[band]/page.tsx)
  title: "합주 일정",
  description: "밴드 합주 일정",
  // members' names are on these pages: kept out of search results
  robots: { index: false, follow: false },
  appleWebApp: { title: "UJR", statusBarStyle: "default" },
  icons: { apple: "/ujr-apple.png" },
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

// Ask for the schedule while the scripts are still on their way (picked up by fetchState in ui.tsx). The band is the one
// in the address (/niwaka), else the one this device was last in, else UJR on a device with a profile from before there
// were bands (firstBand in ui.tsx); on the list of bands there is nothing to ask for yet.
const EARLY = `try{var m=/^\\/([a-z0-9]+)$/.exec(location.pathname),s=localStorage.getItem("ujr.band"),b=m?m[1]:s?JSON.parse(s):localStorage.getItem("ujr.me")?"ujr":null;if(b)window.__state={band:b,text:fetch("/api/state?band="+encodeURIComponent(b),{cache:"no-store"}).then(function(r){return r.ok?r.text():null},function(){return null})}}catch(e){}`;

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
