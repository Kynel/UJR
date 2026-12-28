import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BANDS, bandOf } from "@/lib/rooms";
import App from "../ui";

/** /niwaka: the site, opened on one band (the page itself reads the band from its address: firstBand in ui.tsx). */
export const generateStaticParams = () => BANDS.map((b) => ({ band: b.id }));

export async function generateMetadata({ params }: PageProps<"/[band]">): Promise<Metadata> {
  const band = bandOf((await params).band);
  if (!band) return {};
  // added to a phone's home screen from here, the app carries the band's name and opens on the band
  return { title: band.name, description: `${band.name} 합주 일정`, appleWebApp: { title: band.name, statusBarStyle: "default" }, manifest: `/${band.id}/app.webmanifest`, icons: { apple: `/${band.id}-apple.png` } };
}

export default async function Page({ params }: PageProps<"/[band]">) {
  if (!bandOf((await params).band)) notFound();
  return <App />;
}
