"use client";

import { useState } from "react";
import Link from "next/link";

import { Flag, RotateCcw, Star } from "lucide-react";

import { useMyReportedReviews } from "@/features/reviews/hooks/useMyReportedReviews";

import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

import type { UserReviewControllerListMyReportedReviewsStatus } from "@/lib/api/generated/schemas";

type StatusFilter = "all" | UserReviewControllerListMyReportedReviewsStatus;

const STATUS_FILTERS: readonly { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "reviewed", label: "Reviewed" },
  { value: "actioned", label: "Actioned" },
  { value: "dismissed", label: "Dismissed" },
];

const STATUS_BADGE_CLASS: Record<string, string> = {
  open:
    "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  reviewed:
    "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  actioned:
    "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
  dismissed: "bg-muted text-muted-foreground border-border",
};

function formatDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function asText(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function ReportedReviewsTab(): React.ReactElement {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const { reports, isLoading, error, refetch } = useMyReportedReviews(
    statusFilter === "all" ? undefined : statusFilter,
  );

  return (
    <section
      aria-label="Reported reviews"
      className="mt-6 space-y-4"
      data-testid="my-profile-reported-reviews-tab"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Reported reviews
          </h2>
          <p className="text-xs text-muted-foreground">
            Track the moderation status of reviews you have reported.
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter reports by status"
        >
          {STATUS_FILTERS.map((filter) => {
            const active = statusFilter === filter.value;
            return (
              <Button
                key={filter.value}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                onClick={() => setStatusFilter(filter.value)}
                className="h-7 rounded-full px-3 text-xs"
              >
                {filter.label}
              </Button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3" aria-busy="true">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-border/70 bg-card p-4 space-y-2.5"
            >
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-border/70 bg-card p-5 flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground" role="status">
            Couldn&apos;t load your reported reviews.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={refetch}>
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/80 bg-card/50 p-8 text-center space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Flag className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-foreground">
            No reported reviews
          </p>
          <p className="text-xs text-muted-foreground">
            {statusFilter === "all"
              ? "Reviews you report will appear here with their moderation status."
              : `You have no ${statusFilter} review reports.`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => {
            const quizId = asText(report.quizId);
            const quizTitle = asText(report.quizTitle) ?? "Quiz";
            const reviewer = asText(report.reviewerUsername);
            const rating = asNumber(report.rating);
            const status = String(report.status);
            const reason = String(report.reason).replace(/_/g, " ");
            const badgeClass =
              STATUS_BADGE_CLASS[status] ??
              "bg-muted text-muted-foreground border-border";

            return (
              <article
                key={report.reportId}
                className="rounded-xl border border-border/70 bg-card p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    {quizId ? (
                      <Link
                        href={`/quizzes/${quizId}`}
                        className="text-sm font-semibold text-foreground hover:text-brand transition-colors line-clamp-1"
                      >
                        {quizTitle}
                      </Link>
                    ) : (
                      <p className="text-sm font-semibold text-foreground line-clamp-1">
                        {quizTitle}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {reviewer ? <span>Review by @{reviewer}</span> : null}
                      {rating !== null ? (
                        <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
                          <Star
                            className="h-3 w-3 fill-amber-500 text-amber-500"
                            aria-hidden="true"
                          />
                          {rating}/5
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${badgeClass}`}
                  >
                    {status}
                  </span>
                </div>

                {report.comment ? (
                  <p className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground line-clamp-3">
                    &ldquo;{report.comment}&rdquo;
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
                  <span className="capitalize">
                    Reason:{" "}
                    <strong className="font-medium text-foreground">
                      {reason}
                    </strong>
                    {report.details ? ` — ${report.details}` : ""}
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatDate(report.createdAt)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
