import type { MetadataRoute } from "next";
import { APP_NAME, TAGLINE } from "@/lib/brand";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME, short_name: APP_NAME, description: TAGLINE, id: "/", start_url: "/", display: "standalone",
    background_color: "#e9eef6", theme_color: "#e9eef6",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
