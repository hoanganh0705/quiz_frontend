import type { Metadata } from "next";

import { PublicProfilePage } from "@/features/users/pages/PublicProfilePage";

import { buildMetadata } from "@/shared/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ name: string }>;
}): Promise<Metadata> {
  const { name } = await params;
  const displayName = name
    ? name.charAt(0).toUpperCase() + name.slice(1)
    : "User";

  return buildMetadata({
    title: `${displayName} | QuizHub Profile`,
    description: `View ${displayName}'s achievements and quiz performance on QuizHub.`,
    path: `/profile/${name}`,
  });
}

export default async function ProfileRoute({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;

  return <PublicProfilePage identifier={name} />;
}
