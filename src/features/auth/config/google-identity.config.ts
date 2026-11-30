import { env } from "@/shared/config/env";

export const GOOGLE_SCOPES = ["openid", "email", "profile"] as const;

export function isGoogleAuthConfigured(): boolean {
  return env.googleClientId.length > 0;
}

export function getGoogleClientId(): string {
  return env.googleClientId;
}

export function getGoogleAuthRequestConfig(): {
  client_id: string;
  scope: string;
} {
  return {
    client_id: env.googleClientId,
    scope: GOOGLE_SCOPES.join(" "),
  };
}
