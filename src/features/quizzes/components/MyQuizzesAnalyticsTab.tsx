import { BarChart3, BookOpen, Star, TrendingUp } from "lucide-react";

import { EmptyState } from "@/components/ui/EmptyState";
import { MetricCard } from "@/components/ui/MetricCard";

import { MyQuizzesAnalyticsSkeleton } from "./MyQuizzesAnalyticsSkeleton";

import type { MyQuizzesAnalytics } from "@/features/quizzes/types/my-quizzes";

interface MyQuizzesAnalyticsTabProps {
  analytics: MyQuizzesAnalytics | null;
  isLoading: boolean;
}

function isAllZero(a: MyQuizzesAnalytics): boolean {
  return (
    a.totalAttempts === 0 && a.totalReviews === 0 && a.publishedQuizzes === 0
  );
}

export function MyQuizzesAnalyticsTab({
  analytics,
  isLoading,
}: MyQuizzesAnalyticsTabProps): React.ReactElement {
  if (isLoading) {
    return <MyQuizzesAnalyticsSkeleton />;
  }

  if (!analytics || isAllZero(analytics)) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No analytics yet"
        description="Publish a quiz and share it to see attempts, reviews, and ratings here."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricCard
        icon={TrendingUp}
        label="Total Attempts"
        value={analytics.totalAttempts.toLocaleString()}
        tone="accent"
      />
      <MetricCard
        icon={BookOpen}
        label="Total Reviews"
        value={analytics.totalReviews.toLocaleString()}
        tone="emerald"
      />
      <MetricCard
        icon={Star}
        label="Average Rating"
        value={analytics.averageRating.toFixed(1)}
        tone="yellow"
      />
      <MetricCard
        icon={BarChart3}
        label="Quizzes Published"
        value={analytics.publishedQuizzes}
        tone="amber"
      />
    </div>
  );
}
