import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PublicProfilePage } from "@/features/users/pages/PublicProfilePage";

import { buildMetadata } from "@/shared/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ userId: string }>;
}): Promise<Metadata> {
  const { userId } = await params;

  return buildMetadata({
    title: "User Profile | QuizHub",
    description: "View user profile, achievements, and quizzes on QuizHub.",
    path: `/users/${userId}`,
  });
}

export default async function UserProfileRoute({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;

  if (userId === "me") {
    redirect("/my-profile");
  }

  return <PublicProfilePage identifier={userId} />;
}
