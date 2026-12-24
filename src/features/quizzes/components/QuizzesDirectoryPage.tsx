"use client";

/**
 * `<QuizzesDirectoryPage />` — the `/quizzes` route's main composition.
 *
 * Wires:
 *
 *   - `useQuizFiltersUrlSync()` — seeds the store from the URL on
 *     mount; debounces 300 ms before any subsequent URL write. After
 *     the mount-seed it reacts to subsequent `searchParams` changes
 *     (back/forward navigation, shared links).
 *   - The in-memory `useQuizFiltersStore` — single source of truth for
 *     the in-memory filter state.
 *   - `<FilterBar />` slot primitive — renders the three filter
 *     affordances (category / sort / difficulty).
 *     The primitive accepts `state` from the store + `onChange` that
 *     dispatches a `setFilter` per changed field.
 *   - `<QuizListingStrip />` (twice) — the supplementary strips above
 *     the grid: one for the popular rail, one for the trending rail.
 *     The variant only changes the rail label; everything else is
 *     shared so loading / error / empty states stay consistent.
 *   - The `useQuizzesList(state, { limit: 20 })` cursor-paginated
 *     directory below the filter bar (limit matches pagination target — "20 items").
 *   - `<QuizGridEmpty />` — the filter-aware empty state.
 *   - `<QuizGridLoadMore />` — the load-more button.
 *
 * ## Layout & accessibility
 *
 *   - The page is a `<main>` landmark with `aria-labelledby` pointing
 *     to the H1.
 *   - On the initial mount the grid renders 20 `<QuizCardSkeleton />`
 *     items of the same outer dimensions as the resolved cards —
 *     CLS = 0 once the items arrive.
 *   - The strip empty / loading / error states are independent of
 *     the grid's state (an error in the popular strip does NOT block
 *     the directory below it).
 *   - Each card is a real `<Link>` rendered by the shared
 *     `<EntityCard />` primitive so middle-click / right-click /
 *     keyboard navigation all behave like a normal link.
 *
 * ## `initialState` prop
 *
 * The optional `initialState` prop seeds the filter store on mount
 * via `setFilter`. The URL sync hook reads the URL on mount and
 * ALSO seeds the store — the URL wins. `initialState` is preserved
 * for callers that want to compose `QuizzesDirectoryPage` from a
 * route that passes a category slug through props (the legacy
 * `QuizCatalogMainContent` does this).
 */

import Link from "next/link";

import { Flame, Sparkles, TrendingUp, Users } from "lucide-react";

import { QuizCardSkeleton } from "@/components/primitives";
import { EntityCard } from "@/components/primitives/EntityCard/EntityCard";
import { FilterBar } from "@/features/quizzes/components/FilterBar";
import { Button } from "@/components/ui/Button";

import { ApiError } from "@/lib/api";

import { useCategoriesRanked } from "@/features/categories/hooks";
import { QuizGridEmpty } from "@/features/quizzes/components/QuizGridEmpty";
import { QuizGridLoadMore } from "@/features/quizzes/components/QuizGridLoadMore";
import { useQuizFiltersUrlSync } from "@/features/quizzes/hooks/useQuizFiltersUrlSync";
import { useQuizzesList } from "@/features/quizzes/hooks/useQuizzesList";
import { useQuizzesPopular } from "@/features/quizzes/hooks/useQuizzesPopular";
import { useQuizzesTrending } from "@/features/quizzes/hooks/useQuizzesTrending";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";
import { DifficultyBadge } from "@/shared/ui/DifficultyBadge";
import {
  gradientFromId,
  initialsFromId,
} from "@/shared/utils/entity-decoration";

import type { QuizFilterUrlState } from "@/features/quizzes/types/quiz-filter-params";
import type {
  PopularQuizItemDto,
  TrendingQuizItemDto,
} from "@/lib/api/generated/schemas";

const PAGE_LIMIT = 20;
const SKELETON_COUNT = 20;
const STRIP_LIMIT = 10;

export interface QuizzesDirectoryPageProps {
  initialState?: Partial<QuizFilterUrlState>;
}

export function QuizzesDirectoryPage({
  initialState,
}: QuizzesDirectoryPageProps = {}): React.ReactElement {
  const {
    filters: state,
    setFilters,
    resetFilters,
  } = useQuizFiltersUrlSync(initialState);

  // ─── Data: categories for the dropdown ───

  const { categories: rankedCategories } = useCategoriesRanked({ limit: 50 });

  // ─── Data: popular / trending strips ─────────────────────────────────

  const {
    quizzes: popularQuizzes,
    isLoading: popularLoading,
    error: popularError,
  } = useQuizzesPopular({ limit: STRIP_LIMIT });
  const {
    quizzes: trendingQuizzes,
    isLoading: trendingLoading,
    error: trendingError,
  } = useQuizzesTrending({ limit: STRIP_LIMIT });

  // ─── Data: cursor-paginated directory ────────────────────────────────

  const { items, isLoading, isLoadingMore, hasMore, loadMore, error, refresh } =
    useQuizzesList({
      filters: state,
      limit: PAGE_LIMIT,
    });

  return (
    <main
      className={`${PAGE_CONTAINER_CLASS} space-y-10 sm:space-y-12`}
      aria-labelledby="quizzes-directory-title"
      data-testid="quizzes-directory-page"
    >
      <header className="space-y-2 border-b-2 border-border pb-6">
        <h1
          id="quizzes-directory-title"
          className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground"
        >
          All Quizzes
        </h1>
        <p className="max-w-2xl text-sm sm:text-base text-muted-foreground">
          Browse quizzes by category, difficulty, and community activity.
        </p>
      </header>

      {/* Discovery Launchpad Rails */}
      <section className="space-y-8" aria-label="Featured quiz rails">
        <QuizListingStrip
          variant="trending"
          title="Trending now"
          quizzes={trendingQuizzes}
          isLoading={trendingLoading}
          error={trendingError}
        />

        <QuizListingStrip
          variant="popular"
          title="Popular now"
          quizzes={popularQuizzes}
          isLoading={popularLoading}
          error={popularError}
        />
      </section>

      {/* Catalog & Filter Workspace */}
      <section className="space-y-6" aria-label="Quiz directory">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs">
                <Sparkles className="h-4 w-4 stroke-[2.25]" aria-hidden="true" />
              </span>
              <h2
                id="catalog-heading"
                className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground"
              >
                Explore Catalog
              </h2>
            </div>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Filter by category, sort by popularity or freshness, and find your
              next challenge.
            </p>
          </div>
          {items.length > 0 && !isLoading ? (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border-2 border-border bg-card px-3.5 py-1 font-mono text-xs font-extrabold tabular-nums text-foreground">
              Showing {items.length} {items.length === 1 ? "quiz" : "quizzes"}
            </span>
          ) : null}
        </div>

        {/* Filter bar slot primitive — anchored directly above the directory grid */}
        <div
          className="rounded-2xl border-2 border-border bg-accent/45 p-4 sm:p-5 brutal-shadow-sm"
          aria-label="Quiz filters"
        >
          <FilterBar
            state={state}
            categories={rankedCategories}
            onChange={setFilters}
          />
        </div>

        {/* Directory grid */}
        <div aria-labelledby="catalog-heading">
          {isLoading ? (
            <div
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              aria-busy="true"
              aria-label="Loading quizzes"
              data-testid="quizzes-directory-loading"
            >
              {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                <QuizCardSkeleton key={i} />
              ))}
            </div>
          ) : error ? (
            <div
              className="text-center py-12 rounded-2xl border-2 border-destructive bg-card brutal-shadow-sm"
              role="alert"
              data-testid="quizzes-directory-error"
            >
              <p className="text-destructive text-base font-bold mb-4">
                Could not load quizzes. Please try again.
              </p>
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => void refresh()}
                data-testid="quizzes-directory-retry"
              >
                Retry
              </Button>
            </div>
          ) : items.length === 0 ? (
            <QuizGridEmpty
              hasFilters={hasActiveFilters(state)}
              onReset={resetFilters}
            />
          ) : (
            <>
              <div
                className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                role="list"
                aria-label="Quizzes"
                data-testid="quizzes-directory-grid"
              >
                {items.map((item) => (
                  <div key={item.quizId} role="listitem">
                    <DirectoryQuizCard item={item} />
                  </div>
                ))}
              </div>
              <div className="pt-2">
                <QuizGridLoadMore
                  hasMore={hasMore}
                  isLoading={isLoadingMore}
                  onLoadMore={loadMore}
                />
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────

function hasActiveFilters(state: QuizFilterUrlState): boolean {
  return Boolean(
    state.categoryId ||
    state.sort ||
    (state.difficulty && state.difficulty !== "all"),
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────

interface DirectoryQuizCardItem {
  quizId: string;
  slug: string;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  publishedVersion?: { difficulty?: string | null } | null;
}

function DirectoryQuizCard({
  item,
}: {
  item: DirectoryQuizCardItem;
}): React.ReactElement {
  const href = `/quizzes/${item.slug || item.quizId}`;
  const difficulty = item.publishedVersion?.difficulty;

  return (
    <div
      className="relative h-full"
      data-testid="quizzes-directory-card"
      data-quiz-id={item.quizId}
    >
      <EntityCard
        href={href}
        title={item.title}
        description={item.description ?? null}
        imageUrl={item.imageUrl ?? null}
        imageAlt=""
        initials={initialsFromId(item.quizId)}
        fallbackBackground={gradientFromId(item.quizId)}
        aspectRatio="16/9"
        coverSize="md"
        badges={difficulty ? <DifficultyBadge difficulty={difficulty} /> : null}
      />
    </div>
  );
}

type StripVariant = "popular" | "trending";

type StripQuiz = PopularQuizItemDto | TrendingQuizItemDto;

interface QuizListingStripProps {
  variant: StripVariant;
  title: string;
  quizzes: readonly StripQuiz[];
  isLoading: boolean;
  error: ApiError | null;
}

function QuizListingStrip({
  variant,
  title,
  quizzes,
  isLoading,
  error,
}: QuizListingStripProps): React.ReactElement | null {
  const testid = `${variant}-quizzes-strip`;
  const cardTestid = `${variant}-quiz-card`;
  const showSkeleton = isLoading && quizzes.length === 0;
  const showError = !isLoading && error !== null && quizzes.length === 0;

  return (
    <section
      className="space-y-3"
      aria-label={`${variant} quizzes`}
      data-testid={testid}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
          {variant === "trending" ? (
            <span className="inline-flex size-8 items-center justify-center rounded-xl border-2 border-border bg-accent text-brand brutal-shadow-xs">
              <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
            </span>
          ) : (
            <span className="inline-flex size-8 items-center justify-center rounded-xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs">
              <Flame className="h-4 w-4 shrink-0" aria-hidden="true" />
            </span>
          )}
          <span>{title}</span>
        </h2>
      </div>
      {showSkeleton ? (
        <div className="flex gap-4 overflow-x-auto pb-3 pt-1 scroll-px-1 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {Array.from({ length: STRIP_LIMIT }).map((_, i) => (
            <div
              key={i}
              className="flex flex-col justify-between w-[76%] sm:w-[42%] md:w-[29%] lg:w-[26.5%] shrink-0 snap-start rounded-2xl border-2 border-border/30 bg-card p-4 min-h-[108px]"
            >
              <div className="space-y-2">
                <div className="h-4 w-3/4 rounded bg-muted animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-muted animate-pulse" />
              </div>
              <div className="h-6 w-24 rounded-full bg-muted/70 mt-3 animate-pulse" />
            </div>
          ))}
        </div>
      ) : showError ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-2 rounded-2xl border-2 border-destructive bg-destructive/10 p-4 text-sm brutal-shadow-xs"
          data-testid={`${testid}-error`}
        >
          <span className="font-bold text-foreground">
            Couldn’t load {title.toLowerCase()}.
          </span>
          <span className="text-xs text-muted-foreground">
            The catalog below is still usable.
          </span>
        </div>
      ) : quizzes.length === 0 ? null : (
        <div className="flex gap-4 overflow-x-auto pt-2 pb-4 px-2.5 -mx-2.5 scroll-px-2.5 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {quizzes.map((quiz) => (
            <Link
              key={quiz.quizId}
              href={`/quizzes/${quiz.slug || quiz.quizId}`}
              className="group flex flex-col justify-between w-[76%] sm:w-[42%] md:w-[29%] lg:w-[26.5%] shrink-0 snap-start rounded-2xl border-2 border-border bg-card p-4 sm:p-5 brutal-shadow-sm brutal-press"
              data-testid={cardTestid}
              data-quiz-id={quiz.quizId}
            >
              <h3 className="font-display font-extrabold text-base line-clamp-2 text-pretty text-foreground group-hover:text-brand transition-colors leading-snug">
                {quiz.title}
              </h3>
              <div className="mt-3.5 flex items-center text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-brutal-yellow px-3 py-0.5 font-mono text-xs font-extrabold tabular-nums text-sidebar-accent-foreground">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {quiz.totalAttempts}{" "}
                    {quiz.totalAttempts === 1 ? "attempt" : "attempts"}
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
