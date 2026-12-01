"use client";

import Link from "next/link";

import { Bookmark, Clock, Folder } from "lucide-react";

import { useRecentBookmarks } from "@/features/bookmarks/hooks/useRecentBookmarks";

import { Skeleton } from "@/components/ui/Skeleton";

function formatShortDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function RecentBookmarksSection(): React.ReactElement | null {
  const { items, isLoading, error } = useRecentBookmarks(6);

  if (isLoading) {
    return (
      <section
        aria-label="Recently bookmarked quizzes"
        aria-busy="true"
        className="space-y-3"
        data-testid="recent-bookmarks-loading"
      >
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Recently bookmarked
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-border/70 bg-card p-3.5 space-y-2"
            >
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3.5 w-1/2" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (error || items.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Recently bookmarked quizzes"
      className="space-y-3"
      data-testid="recent-bookmarks-section"
    >
      <div className="flex items-center gap-2">
        <Clock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          Recently bookmarked
        </h2>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div
            key={`${item.collectionId}-${item.quizId}`}
            className="group rounded-xl border border-border/70 bg-card p-3.5 transition-colors hover:border-border flex flex-col justify-between gap-2.5"
          >
            <Link
              href={`/quizzes/${item.slug}`}
              className="flex items-start gap-2.5 min-w-0"
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="text-sm font-medium text-foreground group-hover:text-brand line-clamp-2 transition-colors">
                {item.title}
              </span>
            </Link>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <Link
                href={`/bookmarks/${item.collectionId}`}
                className="inline-flex items-center gap-1 rounded-full bg-muted/70 px-2 py-0.5 hover:text-foreground transition-colors truncate max-w-[70%]"
              >
                <Folder className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.collectionName}</span>
              </Link>
              <span className="font-mono tabular-nums shrink-0">
                {formatShortDate(item.bookmarkedAt)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
