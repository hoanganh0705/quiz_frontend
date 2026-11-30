import { siteConfig } from "@/shared/lib/seo";

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteConfig.name,
    short_name: siteConfig.name,
    description: siteConfig.description,
    start_url: "/",
    display: "standalone",
    background_color: "#0b1120",
    theme_color: "#5b46e8",
    icons: [
      {
        src: "/placeholder.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/placeholder.webp",
        sizes: "192x192",
        type: "image/webp",
      },
      {
        src: "/placeholder.webp",
        sizes: "512x512",
        type: "image/webp",
      },
    ],
  };
}
