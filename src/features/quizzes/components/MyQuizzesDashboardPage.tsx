"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

import { Plus, Sparkles } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

import { useMyQuizzes } from "@/features/quizzes/hooks/useMyQuizzes";
import { useMyQuizzesAnalytics } from "@/features/quizzes/hooks/useMyQuizzesAnalytics";
import { useMyQuizzesActiveTab } from "@/features/quizzes/store";

import { Button } from "@/components/ui/Button";

import { MyQuizzesAnalyticsTab } from "./MyQuizzesAnalyticsTab";
import { MyQuizzesTable } from "./MyQuizzesTable";
import { MyQuizzesTabs } from "./MyQuizzesTabs";

export function MyQuizzesDashboardPage(): React.ReactElement {
  const toast = useToast();
  const lastListErrorRef = useRef<unknown>(null);
  const lastAnalyticsErrorRef = useRef<unknown>(null);
  const activeTab = useMyQuizzesActiveTab();

  const isAll = activeTab === "all";
  const isDrafts = activeTab === "drafts";
  const isPublished = activeTab === "published";
  const isAnalytics = activeTab === "analytics";

  const allResult = useMyQuizzes({ tab: "all", enabled: isAll });
  const draftsResult = useMyQuizzes({ tab: "drafts", enabled: isDrafts });
  const publishedResult = useMyQuizzes({
    tab: "published",
    enabled: isPublished,
  });
  const analyticsResult = useMyQuizzesAnalytics({ enabled: isAnalytics });

  const activeListResult = isAll
    ? allResult
    : isDrafts
      ? draftsResult
      : isPublished
        ? publishedResult
        : null;

  useEffect(() => {
    const listError = activeListResult?.error;
    const itemCount = activeListResult?.items.length ?? 0;
    if (!listError || itemCount === 0) {
      lastListErrorRef.current = null;
      return;
    }
    if (lastListErrorRef.current === listError) return;
    lastListErrorRef.current = listError;
    pushErrorToast(toast, listError, "Couldn't load more quizzes");
  }, [activeListResult?.error, activeListResult?.items.length, toast]);

  useEffect(() => {
    if (!isAnalytics || !analyticsResult.error) {
      lastAnalyticsErrorRef.current = null;
      return;
    }
    if (lastAnalyticsErrorRef.current === analyticsResult.error) return;
    lastAnalyticsErrorRef.current = analyticsResult.error;
    pushErrorToast(
      toast,
      analyticsResult.error,
      "Couldn't load quiz analytics",
    );
  }, [isAnalytics, analyticsResult.error, toast]);

  return (
    <div className={`${PAGE_CONTAINER_CLASS} space-y-6`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-mono font-medium tracking-wider uppercase text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Creator Studio</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            My Quizzes
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your created quizzes, draft edits, and view performance analytics.
          </p>
        </div>
        <div>
          <Button
            asChild
            className="w-full shadow-xs transition-all duration-200 hover:-translate-y-0.5 sm:w-auto"
          >
            <Link href="/create-quiz">
              <Plus className="mr-1.5 h-4 w-4" />
              Create Quiz
            </Link>
          </Button>
        </div>
      </div>

      <MyQuizzesTabs
        analyticsContent={
          <MyQuizzesAnalyticsTab
            analytics={analyticsResult.analytics}
            isLoading={analyticsResult.isLoading}
          />
        }
      >
        {(tab) => {
          const result =
            tab === "all"
              ? allResult
              : tab === "drafts"
                ? draftsResult
                : publishedResult;

          return (
            <MyQuizzesTable
              items={result.items}
              isLoading={result.isLoading}
              isLoadingMore={result.isLoadingMore}
              hasMore={result.hasMore}
              loadMore={result.loadMore}
              retryBannerVisible={result.retryBannerVisible ?? false}
              refresh={result.refresh}
              tab={tab}
            />
          );
        }}
      </MyQuizzesTabs>
    </div>
  );
}
