"use client";

import { memo, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { ArrowLeft, Clock, HelpCircle, PartyPopper, Play } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { listQuizzes } from "@/features/quizzes/services/quizzes.service";

import { Button } from "@/components/ui/Button";

import { logger } from "@/shared/log";
import { DifficultyBadge } from "@/shared/ui/DifficultyBadge";
import { formatDurationMs } from "@/shared/utils/format-duration";

import type {
  QuizControllerListQuizzesDifficulty,
  QuizResponseDto,
} from "@/lib/api/generated/schemas";
import type { OnboardingProfile } from "@/features/onboarding/types";

interface QuizRecommendationsStepProps {
  selectedInterests: string[];
  experienceLevel?: OnboardingProfile["experienceLevel"];
  onComplete: () => void;
  onBack: () => void;
}

const EXPERIENCE_TO_DIFFICULTY: Readonly<
  Record<
    OnboardingProfile["experienceLevel"],
    QuizControllerListQuizzesDifficulty
  >
> = {
  beginner: "easy",
  intermediate: "medium",
  advanced: "hard",
};

function extractQuizzes(payload: unknown): QuizResponseDto[] {
  const list = (payload as { data?: QuizResponseDto[] } | undefined)?.data;
  return Array.isArray(list) ? list : [];
}

export const QuizRecommendationsStep = memo(function QuizRecommendationsStep({
  selectedInterests,
  experienceLevel,
  onComplete,
  onBack,
}: QuizRecommendationsStepProps) {
  const toast = useToast();
  const [quizzes, setQuizzes] = useState<QuizResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const interestsKey = selectedInterests.slice(0, 3).join(",");
  const targetDifficulty = experienceLevel
    ? EXPERIENCE_TO_DIFFICULTY[experienceLevel]
    : undefined;

  useEffect(() => {
    let active = true;
    async function fetchQuizzes() {
      setLoading(true);
      try {
        const categoryIds = interestsKey
          ? interestsKey.split(",").filter(Boolean)
          : [];
        const collected: QuizResponseDto[] = [];
        const seen = new Set<string>();
        const pushUnique = (items: QuizResponseDto[]) => {
          for (const quiz of items) {
            if (!seen.has(quiz.quizId)) {
              seen.add(quiz.quizId);
              collected.push(quiz);
            }
          }
        };

        if (categoryIds.length > 0) {
          const perCategoryLimit = Math.max(2, Math.ceil(6 / categoryIds.length));
          const responses = await Promise.all(
            categoryIds.map((categoryId) =>
              listQuizzes({
                categoryId,
                ...(targetDifficulty ? { difficulty: targetDifficulty } : {}),
                limit: perCategoryLimit,
              }),
            ),
          );
          for (const res of responses) {
            pushUnique(extractQuizzes(res));
          }
        }

        // Backfill with featured quizzes (matching difficulty first) if fewer than 6 matched.
        if (collected.length < 6) {
          const fallback = await listQuizzes({
            featured: true,
            ...(targetDifficulty ? { difficulty: targetDifficulty } : {}),
            limit: 6,
          });
          pushUnique(extractQuizzes(fallback));
        }

        if (collected.length < 6 && targetDifficulty) {
          const broadFallback = await listQuizzes({ featured: true, limit: 6 });
          pushUnique(extractQuizzes(broadFallback));
        }

        if (!active) return;
        setQuizzes(collected.slice(0, 6));
        setLoadFailed(false);
      } catch (error) {
        if (!active) return;
        setLoadFailed(true);
        logger.error(
          "onboarding.recommendations",
          "Failed to fetch quizzes",
          error,
        );
        pushErrorToast(toast, error, "Couldn't load recommended quizzes");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    void fetchQuizzes();
    return () => {
      active = false;
    };
  }, [interestsKey, targetDifficulty, toast]);

  const recommendedQuizzes = quizzes.slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <div
          className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-brand/10 mb-2"
          aria-hidden="true"
        >
          <PartyPopper className="w-8 h-8 text-brand" />
        </div>
        <h2 className="text-2xl md:text-3xl font-bold text-foreground">
          You&apos;re all set! 🎉
        </h2>
        <p className="text-muted-foreground">
          Based on your interests, here are some quizzes we think you&apos;ll
          love
        </p>
      </div>

      {/* Quiz Recommendations Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="rounded-xl border border-border bg-card overflow-hidden animate-pulse"
            >
              <div className="h-32 bg-muted" />
              <div className="p-4 space-y-3">
                <div className="h-4 w-3/4 bg-muted rounded" />
                <div className="h-3 w-1/2 bg-muted rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : loadFailed && recommendedQuizzes.length === 0 ? (
        <div
          role="alert"
          className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground"
        >
          We couldn&apos;t load recommendations right now. You can still finish
          onboarding and browse quizzes from the home page.
        </div>
      ) : (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          role="list"
          aria-label="Recommended quizzes"
        >
          {recommendedQuizzes.map((quiz) => (
            <article
              key={quiz.quizId}
              className="group rounded-xl border border-border bg-card overflow-hidden transition-all hover:shadow-lg hover:border-brand/50"
              role="listitem"
            >
              {/* Quiz Image */}
              <div className="relative h-32 overflow-hidden">
                <Image
                  src={quiz.imageUrl ?? "/placeholder.webp"}
                  alt={quiz.title}
                  fill
                  className="object-cover transition-transform group-hover:scale-105"
                />
                <div
                  className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent"
                  aria-hidden="true"
                />
                <DifficultyBadge
                  difficulty={quiz.publishedVersion?.difficulty ?? "medium"}
                  variant="solid"
                  className="absolute top-2 left-2 text-xs"
                />
              </div>

              {/* Quiz Info */}
              <div className="p-4 space-y-3">
                <h3 className="font-semibold text-foreground line-clamp-1">
                  {quiz.title}
                </h3>

                {/* Stats */}
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {quiz.publishedVersion?.durationMs
                      ? formatDurationMs(quiz.publishedVersion.durationMs)
                      : "N/A"}
                  </span>
                  <span className="flex items-center gap-1">
                    <HelpCircle className="w-3 h-3" aria-hidden="true" />
                    {quiz.publishedVersion?.questions?.length ?? 0} Qs
                  </span>
                </div>

                {/* Play Button */}
                <Link href={`/quizzes/${quiz.slug}`} className="block">
                  <Button
                    size="sm"
                    className="w-full bg-brand hover:bg-brand-hover text-white"
                    aria-label={`Play ${quiz.title} quiz`}
                  >
                    <Play className="w-4 h-4 mr-1" aria-hidden="true" />
                    Play Now
                  </Button>
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Completion Section */}
      <div className="text-center space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">
          You can always explore more quizzes from the home page
        </p>
        <nav
          className="flex flex-col sm:flex-row gap-3 justify-center"
          aria-label="Final navigation"
        >
          <Button
            variant="outline"
            onClick={onBack}
            className="flex items-center gap-2"
            aria-label="Go back to previous step"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back
          </Button>
          <Button
            onClick={onComplete}
            size="lg"
            className="bg-brand hover:bg-brand-hover text-white px-8"
            aria-label="Complete onboarding and start exploring"
          >
            Start Exploring QuizHub 🚀
          </Button>
        </nav>
      </div>
    </div>
  );
});
