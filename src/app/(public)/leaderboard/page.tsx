import { Suspense } from "react";

import { LeaderboardArena } from "@/features/leaderboard";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";
import { buildMetadata } from "@/shared/lib/seo";

import LeaderboardLoading from "./loading";

export const metadata = buildMetadata({
  title: "Leaderboard | QuizHub",
  description:
    "Track your personal rank, milestones, ranking history, and global quiz standings.",
  path: "/leaderboard",
});

export default function LeaderboardRoutePage() {
  return (
    <Suspense fallback={<LeaderboardLoading />}>
      <div className={PAGE_CONTAINER_CLASS}>
        <LeaderboardArena />
      </div>
    </Suspense>
  );
}
