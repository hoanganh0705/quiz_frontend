import { env } from "@/shared/config/env";

import type { Metadata } from "next";

export const siteConfig = {
  name: "QuizHub",
  description:
    "Play quizzes, challenge friends, and improve your knowledge every day.",
  get url(): string {
    return env.siteUrl;
  },
};

interface BuildMetadataInput {
  title: string;
  description: string;
  path?: string;
  noIndex?: boolean;
}

export function buildMetadata({
  title,
  description,
  path = "/",
  noIndex = false,
}: BuildMetadataInput): Metadata {
  const url = new URL(path, siteConfig.url).toString();

  return {
    title,
    description,
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      siteName: siteConfig.name,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}
