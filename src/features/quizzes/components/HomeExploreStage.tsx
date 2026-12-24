"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { ArrowRight, Flame, Sparkles, TrendingUp, Users } from "lucide-react";

import { EntityCard } from "@/components/primitives/EntityCard/EntityCard";
import { Button } from "@/components/ui/Button";

import {
  DifficultyBadge,
  normalizeDifficulty,
} from "@/shared/ui/DifficultyBadge";
import {
  gradientFromId,
  initialsFromId,
} from "@/shared/utils/entity-decoration";
import { formatDurationMs } from "@/shared/utils/format-duration";

import type {
  PopularQuizItemDto,
  QuizListItemDto,
  TrendingQuizItemDto,
} from "@/lib/api/generated/schemas";

type ExploreTab = "featured" | "trending" | "popular";
type DifficultyFilter = "all" | "easy" | "medium" | "hard";

const TABS: ReadonlyArray<{
  id: ExploreTab;
  label: string;
  icon: typeof Sparkles;
}> = [
  { id: "featured", label: "Featured", icon: Sparkles },
  { id: "trending", label: "Trending", icon: TrendingUp },
  { id: "popular", label: "Popular", icon: Flame },
];

const DIFFICULTY_PILLS: ReadonlyArray<{
  id: DifficultyFilter;
  label: string;
}> = [
  { id: "all", label: "All" },
  { id: "easy", label: "Easy" },
  { id: "medium", label: "Medium" },
  { id: "hard", label: "Hard" },
];

export interface HomeExploreStageProps {
  featured?: readonly QuizListItemDto[];
  trending?: readonly TrendingQuizItemDto[];
  popular?: readonly PopularQuizItemDto[];
}

export function HomeExploreStage({
  featured = [],
  trending = [],
  popular = [],
}: HomeExploreStageProps): React.ReactElement {
  const [activeTab, setActiveTab] = useState<ExploreTab>("featured");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("all");

  const visibleFeatured = useMemo(() => {
    if (difficulty === "all") return featured.slice(0, 8);
    return featured
      .filter(
        (q) =>
          normalizeDifficulty(q.publishedVersion?.difficulty) === difficulty,
      )
      .slice(0, 8);
  }, [featured, difficulty]);

  const visibleTrending = useMemo(() => trending.slice(0, 8), [trending]);
  const visiblePopular = useMemo(() => popular.slice(0, 8), [popular]);

  const activeCount =
    activeTab === "featured"
      ? visibleFeatured.length
      : activeTab === "trending"
        ? visibleTrending.length
        : visiblePopular.length;

  return (
    <section
      aria-labelledby="home-explore-heading"
      className="space-y-5"
      data-testid="home-explore-stage"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground">
            <Sparkles className="h-5 w-5 stroke-[2.25]" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="home-explore-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground"
            >
              Explore Quizzes
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Switch between curated picks, trending hits, and all-time
              favourites
            </p>
          </div>
        </div>

        <Button asChild variant="outline" size="sm" className="rounded-full">
          <Link href="/quizzes">
            <span>Browse All</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      {/* Unified Neo-Brutalist Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-border bg-accent/45 p-3.5 sm:px-5 brutal-shadow-sm">
        <div
          role="tablist"
          aria-label="Quiz discovery feed"
          className="flex flex-wrap items-center gap-2"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <Button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                variant={active ? "secondary" : "outline"}
                size="sm"
                onClick={() => setActiveTab(tab.id)}
                className="rounded-full px-4"
              >
                <Icon className="h-3.5 w-3.5 stroke-[2.25]" aria-hidden="true" />
                <span>{tab.label}</span>
              </Button>
            );
          })}
        </div>

        {/* Inline Difficulty Filter Pills */}
        <div
          role="group"
          aria-label="Filter by difficulty"
          className="flex flex-wrap items-center gap-1.5"
        >
          {DIFFICULTY_PILLS.map((pill) => {
            const active = activeTab === "featured" && difficulty === pill.id;
            return (
              <Button
                key={pill.id}
                type="button"
                variant={active ? "default" : "outline"}
                size="sm"
                aria-pressed={active}
                onClick={() => {
                  setActiveTab("featured");
                  setDifficulty(pill.id);
                }}
                className="h-8 rounded-full px-3 text-xs"
              >
                {pill.label}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Quiz Grid */}
      {activeCount === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-border bg-card p-10 text-center brutal-shadow-sm">
          <p className="font-display text-lg font-extrabold text-foreground">
            No quizzes match this filter yet
          </p>
          <p className="text-sm text-muted-foreground">
            Try switching tabs or explore the full catalog.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {difficulty !== "all" ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => setDifficulty("all")}
              >
                Show all difficulties
              </Button>
            ) : null}
            <Button asChild size="sm" className="rounded-full">
              <Link
                href={
                  difficulty !== "all"
                    ? `/quizzes?difficulty=${difficulty}`
                    : "/quizzes"
                }
              >
                Browse full catalog
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {activeTab === "featured"
            ? visibleFeatured.map((quiz) => {
                const diff = quiz.publishedVersion?.difficulty;
                const durationMs = quiz.publishedVersion?.durationMs;
                const duration =
                  typeof durationMs === "number" && durationMs > 0
                    ? formatDurationMs(durationMs)
                    : null;
                return (
                  <EntityCard
                    key={quiz.quizId}
                    href={`/quizzes/${quiz.slug || quiz.quizId}`}
                    title={quiz.title}
                    description={quiz.description}
                    imageUrl={quiz.imageUrl}
                    initials={initialsFromId(quiz.quizId)}
                    fallbackBackground={gradientFromId(quiz.quizId)}
                    aspectRatio="16/9"
                    coverSize="md"
                    badges={
                      <>
                        {quiz.isFeatured ? (
                          <span className="rounded-full border-2 border-border bg-brutal-yellow px-2.5 py-0.5 text-xs font-bold text-sidebar-accent-foreground">
                            Featured
                          </span>
                        ) : null}
                        {diff ? <DifficultyBadge difficulty={diff} /> : null}
                      </>
                    }
                    meta={
                      duration ? (
                        <span className="tabular-nums">{duration}</span>
                      ) : null
                    }
                  />
                );
              })
            : (activeTab === "trending"
                ? visibleTrending
                : visiblePopular
              ).map((quiz) => (
                <EntityCard
                  key={quiz.quizId}
                  href={`/quizzes/${quiz.slug || quiz.quizId}`}
                  title={quiz.title}
                  imageUrl={quiz.imageUrl ?? null}
                  initials={initialsFromId(quiz.quizId)}
                  fallbackBackground={gradientFromId(quiz.quizId)}
                  aspectRatio="16/9"
                  coverSize="md"
                  badges={
                    <span className="rounded-full border-2 border-border bg-accent px-2.5 py-0.5 text-xs font-bold text-foreground">
                      {activeTab === "trending" ? "Trending" : "Popular"}
                    </span>
                  }
                  meta={
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-foreground">
                      <Users className="h-3 w-3" aria-hidden="true" />
                      {quiz.totalAttempts}
                    </span>
                  }
                />
              ))}
        </div>
      )}
    </section>
  );
}
