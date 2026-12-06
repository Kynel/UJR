import type { MetadataRoute } from "next";

/** Added to a phone's home screen, the app opens full screen under its own icon. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "UJR",
    short_name: "UJR",
    description: "UJR 합주 일정",
    lang: "ko",
    start_url: "/",
    display: "standalone",
    background_color: "#EFEEEB",
    theme_color: "#EFEEEB",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
