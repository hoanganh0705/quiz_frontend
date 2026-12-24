"use client";

import Link from "next/link";

import { Bookmark, Folder } from "lucide-react";

import { Skeleton } from "@/components/ui/Skeleton";

export interface CompactBookmarkCardProps {
  slug: string;
  title: string;
  collectionId: string;
  collectionName: string;
  meta?: string;
}

export function CompactBookmarkCard({
  slug,
  title,
  collectionId,
  collectionName,
  meta,
}: CompactBookmarkCardProps): React.ReactElement {
  return (
    <div className="group rounded-xl border border-border/70 bg-card p-3.5 transition-colors hover:border-border flex flex-col justify-between gap-2.5">
      <Link
        href={`/quizzes/${slug}`}
        className="flex items-start gap-2.5 min-w-0"
      >
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <Bookmark className="h-4 w-4" aria-hidden="true" />
        </div>
        <span className="text-sm font-medium text-foreground group-hover:text-brand line-clamp-2 transition-colors">
          {title}
        </span>
      </Link>

      {meta !== undefined ? (
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <Link
            href={`/bookmarks/${collectionId}`}
            className="inline-flex items-center gap-1 rounded-full bg-muted/70 px-2 py-0.5 hover:text-foreground transition-colors truncate max-w-[70%]"
          >
            <Folder className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{collectionName}</span>
          </Link>
          <span className="font-mono tabular-nums shrink-0">{meta}</span>
        </div>
      ) : (
        <Link
          href={`/bookmarks/${collectionId}`}
          className="inline-flex w-fit items-center gap-1 rounded-full bg-muted/70 px-2 py-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <Folder className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{collectionName}</span>
        </Link>
      )}
    </div>
  );
}

export function CompactBookmarkCardSkeleton({
  count = 3,
}: {
  count?: number;
}): React.ReactElement {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-xl border border-border/70 bg-card p-3.5 space-y-2"
        >
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3.5 w-1/2" />
        </div>
      ))}
    </div>
  );
}
