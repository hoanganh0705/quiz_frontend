import Link from "next/link";

import { ArrowRight, BookOpen, Play, Sparkles, Timer } from "lucide-react";

import { Button } from "@/components/ui/Button";

import type { QuizListItemDto } from "@/lib/api/generated/schemas";

export interface HomeHeroSectionProps {
  featuredQuiz?: QuizListItemDto | null;
}

function formatDurationMinutes(durationMs: number | undefined): string {
  if (!durationMs || durationMs <= 0) return "Self-paced";
  const minutes = Math.max(1, Math.round(durationMs / 60_000));
  return `${minutes} min`;
}

export function HomeHeroSection({ featuredQuiz = null }: HomeHeroSectionProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-linear-to-br from-card via-card/95 to-secondary/30 p-5 sm:p-7 lg:p-8 shadow-md backdrop-blur-xl">
      {/* Decorative ambient background glows */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-brand/15 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-brand/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 grid gap-6 lg:grid-cols-12 lg:items-center">
        {/* Left Column: Headline and Call-to-actions */}
        <div className="lg:col-span-7 flex flex-col items-start">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight mb-3 leading-[1.2] text-foreground">
            Test Your Knowledge,{" "}
            <span className="text-brand">Compete Live</span> & Earn Rewards
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground mb-6 max-w-xl leading-relaxed">
            Dive into community-crafted challenges across science, history,
            tech, and sports. Level up your rank, challenge friends, and collect
            verifiable achievements.
          </p>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <Button
              asChild
              size="lg"
              className="h-10 px-6 rounded-full bg-brand text-brand-foreground hover:bg-brand-hover shadow-sm hover:shadow-brand/20 transition-all font-semibold flex items-center justify-center gap-2 group w-full sm:w-auto cursor-pointer"
            >
              <Link href="/quizzes">
                <Play className="h-4 w-4 fill-current transition-transform group-hover:translate-x-0.5" />
                <span>Explore Quizzes</span>
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-10 px-5 rounded-full border-border/80 bg-background/60 hover:bg-main-hover backdrop-blur-sm transition-all font-medium flex items-center justify-center gap-2 w-full sm:w-auto cursor-pointer"
            >
              <Link href="/create-quiz">
                <Sparkles className="h-4 w-4 text-brand" />
                <span>Create a Quiz</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Right Column: Live Featured Quiz Spotlight */}
        <div className="lg:col-span-5 hidden lg:block">
          {featuredQuiz ? (
            <div className="relative mx-auto max-w-sm rounded-2xl border border-border/80 bg-background/90 p-5 shadow-xl backdrop-blur-md space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border/60 gap-2">
                <span className="rounded-md bg-brand/15 px-2.5 py-0.5 text-xs font-medium text-brand truncate">
                  {featuredQuiz.categoryName ?? "Featured Quiz"}
                </span>
                {featuredQuiz.publishedVersion?.durationMs ? (
                  <span className="flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400 shrink-0 font-mono tabular-nums">
                    <Timer className="h-3 w-3" aria-hidden="true" />
                    {formatDurationMinutes(
                      featuredQuiz.publishedVersion.durationMs,
                    )}
                  </span>
                ) : null}
              </div>

              <div className="space-y-2">
                <h2 className="text-base font-bold text-foreground line-clamp-2">
                  {featuredQuiz.title}
                </h2>
                {featuredQuiz.description ? (
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {featuredQuiz.description}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  {featuredQuiz.questionCount} questions
                </span>
                <Button asChild size="sm" variant="default" className="gap-1.5">
                  <Link href={`/quizzes/${featuredQuiz.slug}`}>
                    <span>Play Now</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="relative mx-auto max-w-sm rounded-2xl border border-border/80 bg-background/90 p-5 shadow-xl backdrop-blur-md space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-brand">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Daily &amp; Live Arenas</span>
              </div>
              <p className="text-sm font-semibold text-foreground">
                Pick a quiz from the catalog or host a live battle with friends.
              </p>
              <Button asChild size="sm" variant="outline" className="gap-1.5">
                <Link href="/daily-challenge">
                  <span>Open Daily Challenge</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
