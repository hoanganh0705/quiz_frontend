import Image from "next/image";
import Link from "next/link";

import { ArrowRight, BookOpen, Play, Plus, Swords, Timer } from "lucide-react";

import { Button } from "@/components/ui/Button";

import { DifficultyBadge } from "@/shared/ui/DifficultyBadge";
import {
  gradientFromId,
  initialsFromId,
} from "@/shared/utils/entity-decoration";

import type { Category } from "@/features/categories/types";
import type { QuizListItemDto } from "@/lib/api/generated/schemas";

export interface HomeHeroSectionProps {
  featuredQuiz?: QuizListItemDto | null;
  categories?: readonly Category[];
}

function formatDurationMinutes(durationMs: number | undefined): string {
  if (!durationMs || durationMs <= 0) return "Self-paced";
  const minutes = Math.max(1, Math.round(durationMs / 60_000));
  return `${minutes} min`;
}

export function HomeHeroSection({
  featuredQuiz = null,
  categories = [],
}: HomeHeroSectionProps) {
  const quickCategories = categories.slice(0, 6);
  const difficulty = featuredQuiz?.publishedVersion?.difficulty;

  return (
    <section className="rounded-2xl border-[3px] border-border bg-card bg-editorial-grid p-6 sm:p-8 lg:p-10 brutal-shadow-lg">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        {/* Left Column: Editorial Headline, CTAs & Quick Category Chips */}
        <div className="flex flex-col items-start lg:col-span-7">
          <span className="mb-4 inline-flex items-center rounded-full border-2 border-border bg-brutal-yellow px-4 py-1 text-sm font-extrabold text-sidebar-accent-foreground">
            Interactive Trivia Arena
          </span>

          <h1 className="font-display mb-4 text-4xl font-extrabold leading-[1.02] tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem] text-balance">
            Test your knowledge, compete live, and earn rewards
          </h1>

          <p className="mb-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg text-pretty">
            Jump into community-crafted quizzes, race friends in real-time
            battles, and climb the global leaderboard.
          </p>

          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
            <Button
              asChild
              size="lg"
              className="h-12 w-full rounded-full px-7 text-base font-bold sm:w-auto"
            >
              <Link href="/quizzes">
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Start Playing</span>
              </Link>
            </Button>
            <Button
              asChild
              variant="secondary"
              size="lg"
              className="h-12 w-full rounded-full px-6 text-base font-bold sm:w-auto"
            >
              <Link href="/instances">
                <Swords className="h-4 w-4" aria-hidden="true" />
                <span>Live Battles</span>
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-12 w-full rounded-full px-5 text-base font-bold sm:w-auto"
            >
              <Link href="/create-quiz">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create Quiz</span>
              </Link>
            </Button>
          </div>

          {quickCategories.length > 0 ? (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="mr-1 font-mono text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                Topics:
              </span>
              {quickCategories.map((cat) => (
                <Link
                  key={cat.categoryId}
                  href={`/quizzes?categoryId=${encodeURIComponent(cat.categoryId)}`}
                  className="rounded-full border-2 border-border bg-card px-3 py-1 text-xs font-bold text-foreground transition-colors hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        {/* Right Column: Spotlight Quiz Poster Card */}
        <div className="lg:col-span-5">
          {featuredQuiz ? (
            <div className="overflow-hidden rounded-2xl border-2 border-border bg-card brutal-shadow-md">
              {/* Cover Image */}
              <div className="relative aspect-video w-full overflow-hidden border-b-2 border-border bg-muted">
                {featuredQuiz.imageUrl ? (
                  <Image
                    src={featuredQuiz.imageUrl}
                    alt={featuredQuiz.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    priority
                    className="object-cover"
                  />
                ) : (
                  <div
                    style={{ background: gradientFromId(featuredQuiz.quizId) }}
                    className="flex h-full w-full items-center justify-center font-display text-3xl font-extrabold uppercase tracking-wider text-white"
                  >
                    {initialsFromId(featuredQuiz.quizId)}
                  </div>
                )}
                <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border-2 border-border bg-brutal-yellow px-3 py-0.5 text-xs font-extrabold text-sidebar-accent-foreground">
                    Spotlight Pick
                  </span>
                  {featuredQuiz.categoryName ? (
                    <span className="rounded-full border-2 border-border bg-card px-2.5 py-0.5 text-xs font-bold text-foreground">
                      {featuredQuiz.categoryName}
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Poster Details */}
              <div className="space-y-3.5 p-5">
                <div className="space-y-1.5">
                  <h2 className="font-display line-clamp-2 text-xl font-extrabold leading-snug text-foreground">
                    {featuredQuiz.title}
                  </h2>
                  {featuredQuiz.description ? (
                    <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {featuredQuiz.description}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {difficulty ? (
                    <DifficultyBadge difficulty={difficulty} />
                  ) : null}
                  <span className="inline-flex items-center gap-1 rounded-full border-2 border-border bg-background px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-foreground">
                    <BookOpen
                      className="h-3 w-3 text-brand"
                      aria-hidden="true"
                    />
                    {featuredQuiz.questionCount} Qs
                  </span>
                  {featuredQuiz.publishedVersion?.durationMs ? (
                    <span className="inline-flex items-center gap-1 rounded-full border-2 border-border bg-background px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-foreground">
                      <Timer
                        className="h-3 w-3 text-brand"
                        aria-hidden="true"
                      />
                      {formatDurationMinutes(
                        featuredQuiz.publishedVersion.durationMs,
                      )}
                    </span>
                  ) : null}
                </div>

                <div className="border-t-2 border-border/15 pt-3.5">
                  <Button
                    asChild
                    size="default"
                    className="w-full rounded-full"
                  >
                    <Link
                      href={`/quizzes/${featuredQuiz.slug || featuredQuiz.quizId}`}
                    >
                      <span>Play Spotlight Quiz</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 rounded-2xl border-2 border-border bg-brutal-yellow-soft p-6 brutal-shadow-md">
              <p className="font-display text-xl font-extrabold text-foreground">
                Daily &amp; Live Arenas
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Pick a quiz from the catalog or jump into today&apos;s daily
                challenge to keep your streak alive.
              </p>
              <Button asChild size="default" className="rounded-full px-5">
                <Link href="/daily-challenge">
                  <span>Open Daily Challenge</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
