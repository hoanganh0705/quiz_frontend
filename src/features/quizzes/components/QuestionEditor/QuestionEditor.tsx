"use client";

import { memo, useCallback, useEffect, useState } from "react";

import { useToast } from "@/providers/ToastProvider";

import {
  useDeleteVersionQuestion,
  useUpdateVersionQuestion,
} from "@/features/quizzes/hooks";
import {
  AuthorDtoInvariantError,
  assertAuthorQuestionDto,
} from "@/features/quizzes/invariants/dto-type-check";

import { ConfirmDialog } from "@/components/primitives/ConfirmDialog/ConfirmDialog";

import { logger } from "@/shared/log";

import { BulkQuestionForm } from "./BulkQuestionForm";
import { PublishReadinessCounter } from "./PublishReadinessCounter";
import { QuestionEditDialog } from "./QuestionEditDialog";
import { QuestionList } from "./QuestionList";
import { SingleQuestionForm } from "./SingleQuestionForm";

import type {
  CreateQuestionDto,
  QuizAuthorQuestionDto,
} from "@/features/quizzes/types/author-dtos";

type ViewMode = "single" | "bulk";

export interface QuestionEditorProps {
  quizId: string;

  versionId: string;

  versionNumber: number;

  questions: QuizAuthorQuestionDto[];

  publishReadiness: {
    current: number;
    required: number;
    isReady: boolean;
  };

  isDraft: boolean;

  onPublish?: () => void;

  isPublishing?: boolean;

  onQuestionAdded: () => void;

  onError: (error: { code: string; message: string }) => void;
}

export const QuestionEditor = memo(function QuestionEditor({
  quizId,
  versionId,
  versionNumber,
  questions,
  publishReadiness,
  isDraft,
  onPublish,
  isPublishing = false,
  onQuestionAdded,
  onError,
}: QuestionEditorProps): React.ReactElement {
  const { push } = useToast();
  const [viewMode, setViewMode] = useState<ViewMode>("single");

  const [singleFormKey, setSingleFormKey] = useState(0);
  const [bulkFormKey, setBulkFormKey] = useState(0);
  const [editingQuestion, setEditingQuestion] =
    useState<QuizAuthorQuestionDto | null>(null);
  const [pendingDeleteQuestion, setPendingDeleteQuestion] =
    useState<QuizAuthorQuestionDto | null>(null);

  const { updateQuestion, isSubmitting: isUpdatingQuestion } =
    useUpdateVersionQuestion({
      onSuccess: () => {
        setEditingQuestion(null);
        push({
          title: "Question updated",
          body: "Your question changes have been saved.",
          durationMs: 4000,
          variant: "success",
        });
        onQuestionAdded();
      },
      onError: (err) => {
        onError({ code: err.code, message: err.message });
      },
    });

  const { deleteQuestion, deletingQuestionId } = useDeleteVersionQuestion({
    onSuccess: () => {
      setPendingDeleteQuestion(null);
      push({
        title: "Question deleted",
        body: "The question has been removed from this draft.",
        durationMs: 4000,
        variant: "success",
      });
      onQuestionAdded();
    },
    onError: (err) => {
      onError({ code: err.code, message: err.message });
    },
  });

  const handleEditSubmit = useCallback(
    async (
      questionId: string,
      payload: Omit<CreateQuestionDto, "position">,
    ) => {
      try {
        await updateQuestion(quizId, versionId, questionId, payload);
      } catch {
        // Surfaced via onError callback
      }
    },
    [quizId, updateQuestion, versionId],
  );

  const handleDeleteConfirm = useCallback(async () => {
    if (!pendingDeleteQuestion) return;
    try {
      await deleteQuestion(
        quizId,
        versionId,
        pendingDeleteQuestion.questionId,
      );
    } catch {
      // Surfaced via onError callback
    }
  }, [deleteQuestion, pendingDeleteQuestion, quizId, versionId]);

  useEffect(() => {
    try {
      assertAuthorQuestionDto(questions);
    } catch (err) {
      if (process.env.NODE_ENV === "development") {
        logger.warn(
          "quizzes.question-editor",
          "Author DTO invariant violation",
          err,
        );
      }

      onError({
        code: "GLOBAL_INTERNAL_ERROR",
        message: "Unable to load questions safely. Please refresh and try again.",
      });
    }
  }, [questions, onError]);

  const handleTabChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
  }, []);

  const handleQuestionAdded = useCallback(() => {
    onQuestionAdded();

    setSingleFormKey((k) => k + 1);
  }, [onQuestionAdded]);

  const handleBulkQuestionsAdded = useCallback(() => {
    onQuestionAdded();

    setBulkFormKey((k) => k + 1);
  }, [onQuestionAdded]);

  return (
    <div className="space-y-8" data-testid="question-editor">
      {/* Tab buttons */}
      <div className="flex items-center gap-4 border-b border-border">
        <button
          type="button"
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            viewMode === "single"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => handleTabChange("single")}
          aria-selected={viewMode === "single"}
          role="tab"
        >
          Add Single Question
        </button>
        <button
          type="button"
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            viewMode === "bulk"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => handleTabChange("bulk")}
          aria-selected={viewMode === "bulk"}
          role="tab"
        >
          Bulk Add
        </button>
      </div>

      {/* Publish readiness counter */}
      <PublishReadinessCounter
        current={publishReadiness.current}
        required={publishReadiness.required}
        isReady={publishReadiness.isReady}
        isDraft={isDraft}
        onPublish={onPublish}
        isPublishing={isPublishing}
      />

      {/* Question list */}
      <QuestionList
        questions={questions}
        isDraft={isDraft}
        deletingQuestionId={deletingQuestionId}
        onEditQuestion={setEditingQuestion}
        onDeleteQuestion={setPendingDeleteQuestion}
      />

      <QuestionEditDialog
        key={editingQuestion?.questionId ?? "closed"}
        question={editingQuestion}
        isSubmitting={isUpdatingQuestion}
        onClose={() => setEditingQuestion(null)}
        onSubmit={handleEditSubmit}
      />

      <ConfirmDialog
        open={pendingDeleteQuestion !== null}
        kind="destructive-permanent"
        entityLabel={
          pendingDeleteQuestion
            ? `question #${pendingDeleteQuestion.position}`
            : "question"
        }
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setPendingDeleteQuestion(null)}
        loading={deletingQuestionId !== null}
      />

      {/* Active form */}
      <div role="tabpanel" data-testid={`question-form-${viewMode}`}>
        {viewMode === "single" ? (
          <SingleQuestionForm
            key={`single-${singleFormKey}`}
            quizId={quizId}
            versionId={versionId}
            versionNumber={versionNumber}
            questionCount={questions.length}
            isDraft={isDraft}
            onSuccess={handleQuestionAdded}
            onError={onError}
          />
        ) : (
          <BulkQuestionForm
            key={`bulk-${bulkFormKey}`}
            quizId={quizId}
            versionId={versionId}
            questionCount={questions.length}
            isDraft={isDraft}
            onSuccess={handleBulkQuestionsAdded}
            onError={onError}
          />
        )}
      </div>
    </div>
  );
});
