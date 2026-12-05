/**
 * Authoritative Single Source of Truth (SSOT) for public runtime environment
 * configuration.
 *
 * Every `process.env.NEXT_PUBLIC_*` access uses a static property lookup so
 * Next.js can inline values into client bundles while getter evaluation keeps
 * unit tests able to override `process.env` dynamically.
 */

const DEFAULT_API_URL = "http://localhost:8080";
const DEFAULT_SITE_URL = "https://quizhub.example.com";

export const env = {
  get apiUrl(): string {
    return process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL;
  },

  get wsUrl(): string {
    return (
      process.env.NEXT_PUBLIC_WS_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      DEFAULT_API_URL
    );
  },

  get siteUrl(): string {
    return process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL;
  },

  get storagePublicUrl(): string {
    return (
      process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL ||
      process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
      ""
    );
  },

  get googleClientId(): string {
    return process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
  },

  get sentryDsn(): string {
    return process.env.NEXT_PUBLIC_SENTRY_DSN ?? "";
  },

  get paymentsEnabled(): boolean {
    const raw = (process.env.NEXT_PUBLIC_PAYMENTS_ENABLED ?? "")
      .trim()
      .toLowerCase();
    return raw === "true" || raw === "1" || raw === "yes";
  },

  get isDev(): boolean {
    return process.env.NODE_ENV !== "production";
  },

  get isProd(): boolean {
    return process.env.NODE_ENV === "production";
  },

  get isTest(): boolean {
    return process.env.NODE_ENV === "test";
  },
} as const;
