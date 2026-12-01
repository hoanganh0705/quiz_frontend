"use client";

import type { ReactElement } from "react";

import type { SocialListKind as _SocialListKind } from "./SocialListKind";

export type SocialListKind = _SocialListKind;

interface SocialListPlaceholderProps {
  kind: SocialListKind;
  targetUserId?: string | null;
}

const COPY: Record<SocialListKind, { title: string; description: string }> = {
  friends: {
    title: "Friends",
    description: "See this user's friends. Sign in to view the full list.",
  },
  blocked: {
    title: "Blocked users",
    description:
      "See the users you have blocked. Sign in to view your full list.",
  },
  "mutual-friends": {
    title: "Mutual friends",
    description: "See the friends you share with this user.",
  },
};

export function SocialListPlaceholder({
  kind,
}: SocialListPlaceholderProps): ReactElement {
  const copy = COPY[kind];
  return (
    <section
      data-testid={`social-list-placeholder-${kind}`}
      aria-label={`${copy.title} (placeholder)`}
      className="flex flex-col gap-2 p-6"
    >
      <h2 className="text-lg font-semibold">{copy.title}</h2>
      <p className="text-sm text-muted-foreground">{copy.description}</p>
    </section>
  );
}
