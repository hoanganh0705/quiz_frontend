"use client";

import { Search, X } from "lucide-react";

import { useSearchBookmarks } from "@/features/bookmarks/hooks/useSearchBookmarks";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

import {
  CompactBookmarkCard,
  CompactBookmarkCardSkeleton,
} from "./CompactBookmarkCard";

export interface BookmarksSearchSectionProps {
  query: string;
  onQueryChange: (next: string) => void;
}

export function BookmarksSearchSection({
  query,
  onQueryChange,
}: BookmarksSearchSectionProps): React.ReactElement {
  const trimmed = query.trim();
  const isSearching = trimmed.length >= 2;
  const { items, isLoading, error } = useSearchBookmarks(trimmed, 12);

  return (
    <div className="space-y-4" data-testid="bookmarks-search-section">
      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search bookmarked quizzes..."
          aria-label="Search bookmarked quizzes"
          className="pl-9 pr-9"
          data-testid="bookmarks-search-input"
        />
        {query.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onQueryChange("")}
            aria-label="Clear search"
            className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 p-0"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        ) : null}
      </div>

      {trimmed.length === 1 ? (
        <p className="text-xs text-muted-foreground">
          Type at least 2 characters to search your bookmarks.
        </p>
      ) : null}

      {isSearching ? (
        <section aria-label="Bookmark search results" className="space-y-3">
          {isLoading ? (
            <CompactBookmarkCardSkeleton />
          ) : error ? (
            <p className="text-sm text-muted-foreground" role="status">
              Couldn&apos;t search bookmarks right now. Please try again.
            </p>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-card/50 p-6 text-center">
              <p className="text-sm font-medium text-foreground">
                No bookmarked quizzes match &ldquo;{trimmed}&rdquo;
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try a different title or keyword.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <CompactBookmarkCard
                  key={`${item.collectionId}-${item.quizId}`}
                  slug={item.slug}
                  title={item.title}
                  collectionId={item.collectionId}
                  collectionName={item.collectionName}
                />
              ))}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
