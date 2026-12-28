import { BANDS, bandOf } from "@/lib/rooms";

export const generateStaticParams = () => BANDS.map((b) => ({ band: b.id }));

/** A band's own web app manifest: from /niwaka, the home-screen app is called NIWAKA and opens on NIWAKA. */
export async function GET(_: Request, { params }: RouteContext<"/[band]/app.webmanifest">) {
  const band = bandOf((await params).band);
  if (!band) return new Response(null, { status: 404 });
  return Response.json(
    {
      name: band.name,
      short_name: band.name,
      description: `${band.name} 합주 일정`,
      lang: "ko",
      start_url: `/${band.id}`,
      display: "standalone",
      background_color: "#EFEEEB",
      theme_color: "#EFEEEB",
      icons: [
        { src: `/${band.id}-192.png`, sizes: "192x192", type: "image/png" },
        { src: `/${band.id}-512.png`, sizes: "512x512", type: "image/png" },
        { src: `/${band.id}-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "content-type": "application/manifest+json" } },
  );
}
