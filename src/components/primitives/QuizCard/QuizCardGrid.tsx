import { cn } from "@/shared/utils/merge-class-names";

import { QuizCard } from "./QuizCard";
import { QuizCardSkeleton } from "./QuizCardSkeleton";

import type { QuizListItemDto } from "@/lib/api/generated/schemas";

const GRID =
  "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

export interface QuizCardGridProps<T = QuizListItemDto> {
  items?: readonly T[];
  toQuiz?: (item: T) => QuizListItemDto;
  skeletonCount?: number;
  className?: string;
}

function isQuizListItem(value: unknown): value is QuizListItemDto {
  return (
    typeof value === "object" &&
    value !== null &&
    "quizId" in value &&
    typeof (value as { quizId: unknown }).quizId === "string"
  );
}

export function QuizCardGrid<T = QuizListItemDto>({
  items,
  toQuiz,
  skeletonCount = 0,
  className,
}: QuizCardGridProps<T>) {
  const hasItems = Array.isArray(items) && items.length > 0;

  if (hasItems) {
    const resolveQuiz = (item: T): QuizListItemDto => {
      if (toQuiz) return toQuiz(item);
      if (isQuizListItem(item)) return item;
      throw new Error(
        "[QuizCardGrid] `toQuiz` prop is required when `items` elements are not `QuizListItemDto`.",
      );
    };
    return (
      <div className={cn(GRID, className)} data-testid="quiz-card-grid">
        {items.map((item) => {
          const quiz = resolveQuiz(item);
          return <QuizCard key={quiz.quizId} quiz={quiz} />;
        })}
      </div>
    );
  }

  if (skeletonCount > 0) {
    return (
      <div
        className={cn(GRID, className)}
        data-testid="quiz-card-grid-skeletons"
      >
        {Array.from({ length: skeletonCount }, (_, i) => (
          <QuizCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  return <div className={cn(GRID, className)} data-testid="quiz-card-grid" />;
}
