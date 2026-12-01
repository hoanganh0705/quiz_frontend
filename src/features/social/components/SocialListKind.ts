export type SocialListKind = "friends" | "blocked" | "mutual-friends";

export const SOCIAL_LIST_KINDS: readonly SocialListKind[] = [
  "friends",
  "blocked",
  "mutual-friends",
] as const;
