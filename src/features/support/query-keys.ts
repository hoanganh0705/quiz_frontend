export const SUPPORT_KEYS = {
  all: ["support"] as const,
  info: () => ["support", "info"] as const,
  faqs: () => ["support", "faqs"] as const,
  articles: () => ["support", "articles"] as const,
  article: (slug: string) => ["support", "articles", slug] as const,
} as const;
