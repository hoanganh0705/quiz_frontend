import {
  ADMIN_ROUTE_PREFIXES,
  AUTH_ROUTES,
  PROTECTED_SHELL_PREFIXES,
} from "@/shared/config/routes";
import { siteConfig } from "@/shared/lib/seo";

import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          ...ADMIN_ROUTE_PREFIXES,
          ...PROTECTED_SHELL_PREFIXES,
          ...AUTH_ROUTES,
        ],
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  };
}
