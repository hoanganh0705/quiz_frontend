"use client";

import { memo } from "react";

import {
  AlignLeft,
  CheckSquare,
  Circle,
  GripVertical,
  Loader2,
  Pencil,
  ToggleLeft,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";

import type {
  QuestionType,
  QuizAuthorQuestionDto,
} from "@/features/quizzes/types/author-dtos";

const QUESTION_TYPE_CONFIG: Record<
  QuestionType,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  single_choice: { label: "Single choice", icon: Circle },
  multiple_choice: { label: "Multiple choice", icon: CheckSquare },
  true_false: { label: "True/False", icon: ToggleLeft },
  short_answer: { label: "Short answer", icon: AlignLeft },
};

function getQuestionTypeConfig(type: string): {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
} {
  return (
    QUESTION_TYPE_CONFIG[type as QuestionType] ??
    QUESTION_TYPE_CONFIG.single_choice
  );
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}…`;
}

function countCorrectAnswers(question: QuizAuthorQuestionDto): number {
  return question.answerOptions.filter((opt) => opt.isCorrect).length;
}

export interface QuestionListItemProps {
  question: QuizAuthorQuestionDto;
  isDraft?: boolean;
  isDeleting?: boolean;
  onEdit?: (question: QuizAuthorQuestionDto) => void;
  onDelete?: (question: QuizAuthorQuestionDto) => void;
}

export const QuestionListItem = memo(function QuestionListItem({
  question,
  isDraft = true,
  isDeleting = false,
  onEdit,
  onDelete,
}: QuestionListItemProps): React.ReactElement {
  const typeConfig = getQuestionTypeConfig(
    question.questionType ?? "single_choice",
  );
  const TypeIcon = typeConfig.icon;
  const correctCount = countCorrectAnswers(question);
  const hasExplanations =
    Boolean(question.explanation?.trim()) ||
    question.answerOptions.some((opt) => Boolean(opt.explanation?.trim()));
  const truncatedText = truncateText(question.questionText, 100);
  const actionsDisabled = !isDraft || isDeleting;

  return (
    <div
      className="flex items-start gap-3 rounded-lg border bg-card p-4 transition-colors hover:bg-muted/50"
      data-testid={`question-item-${question.questionId}`}
    >
      <div className="flex h-8 items-center justify-center rounded text-muted-foreground/60">
        <GripVertical className="h-5 w-5" aria-hidden="true" />
      </div>

      <div className="flex h-8 items-center gap-2 rounded-full bg-secondary px-3">
        <TypeIcon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <span className="text-xs font-medium">{typeConfig.label}</span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm" title={question.questionText}>
          {truncatedText}
        </p>

        <p className="mt-1 text-xs text-muted-foreground">
          {correctCount === 1
            ? "1 correct answer"
            : `${correctCount} correct answers`}
          {hasExplanations ? " · Has explanations" : ""}
        </p>
      </div>

      {question.imageUrl && (
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={question.imageUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        </div>
      )}

      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-mono font-medium tabular-nums">
        {question.position}
      </div>

      <div className="flex items-center gap-1.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              disabled={actionsDisabled || !onEdit}
              onClick={() => onEdit?.(question)}
              aria-label="Edit question"
              data-testid={`question-edit-${question.questionId}`}
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {isDraft ? "Edit question" : "Published versions cannot be edited"}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
              disabled={actionsDisabled || !onDelete}
              onClick={() => onDelete?.(question)}
              aria-label="Delete question"
              data-testid={`question-delete-${question.questionId}`}
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {isDraft
              ? "Delete question"
              : "Published versions cannot be modified"}
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
});

export function QuestionListItemSkeleton(): React.ReactElement {
  return (
    <div
      className="flex items-start gap-3 rounded-lg border bg-card p-4"
      data-testid="question-item-skeleton"
    >
      <Skeleton className="h-8 w-8 rounded" />
      <Skeleton className="h-8 w-32 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/4" />
      </div>
      <Skeleton className="h-8 w-8 rounded-full" />
      <Skeleton className="h-8 w-8 rounded" />
    </div>
  );
}
