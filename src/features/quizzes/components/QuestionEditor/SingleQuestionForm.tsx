"use client";

import { memo, useCallback, useEffect, useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";

import { deriveUrlClient } from "@/lib/storage/public-id-pattern";

import { useCreateVersionQuestion } from "@/features/quizzes/hooks";
import {
  createQuestionSchema,
  type CreateQuestionFormValues,
} from "@/features/quizzes/validation/question-schemas";
import { StandaloneImageUpload } from "@/features/uploads/components/StandaloneImageUpload";

import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";

import { AnswerOptionsEditor, type AnswerOption } from "./AnswerOptionsEditor";
import { QuestionTypeSelect } from "./QuestionTypeSelect";

import type { QuestionType } from "@/features/quizzes/types/author-dtos";

const TEXT_MAX_LENGTH = 1000;
const EXPLANATION_MAX_LENGTH = 2000;

export interface SingleQuestionFormProps {
  quizId: string;

  versionId: string;

  versionNumber: number;

  questionCount: number;

  isDraft: boolean;

  onSuccess: () => void;

  onError: (error: { code: string; message: string }) => void;
}

function getDefaultOptions(questionType: QuestionType): AnswerOption[] {
  switch (questionType) {
    case "true_false":
      return [
        {
          id: "true",
          position: 1,
          value: "True",
          isCorrect: false,
          explanation: "",
        },
        {
          id: "false",
          position: 2,
          value: "False",
          isCorrect: false,
          explanation: "",
        },
      ];
    case "single_choice":
    case "multiple_choice":
    default:
      return [
        {
          id: crypto.randomUUID(),
          position: 1,
          value: "",
          isCorrect: false,
          explanation: "",
        },
        {
          id: crypto.randomUUID(),
          position: 2,
          value: "",
          isCorrect: false,
          explanation: "",
        },
      ];
    case "short_answer":
      return [];
  }
}

export const SingleQuestionForm = memo(function SingleQuestionForm({
  quizId,
  versionId,
  versionNumber,
  questionCount,
  isDraft,
  onSuccess,
  onError,
}: SingleQuestionFormProps): React.ReactElement {
  const [questionType, setQuestionType] =
    useState<QuestionType>("single_choice");
  const [options, setOptions] = useState<AnswerOption[]>(
    getDefaultOptions("single_choice"),
  );
  const [localOptionsError, setLocalOptionsError] = useState<string | null>(
    null,
  );

  const form = useForm<CreateQuestionFormValues>({
    resolver: zodResolver(createQuestionSchema),
    defaultValues: {
      questionText: "",
      explanation: "",
      imageUrl: "",
      questionType: "single_choice",
      answerOptions: options,
    },
    mode: "onBlur",
  });
  const {
    register,
    formState: { errors },
    setError,
    reset,
  } = form;

  const {
    createQuestion,
    isSubmitting,
    error: hookError,
    fieldErrors,
    cooldownSeconds,
  } = useCreateVersionQuestion({
    onSuccess: () => {
      reset({
        questionText: "",
        explanation: "",
        imageUrl: "",
        questionType,
        answerOptions: options,
      });
      setOptions(getDefaultOptions(questionType));
      onSuccess();
    },
    onError: (err) => {
      onError({ code: err.code, message: err.message });
    },
  });

  useEffect(() => {
    const validFields = new Set<keyof CreateQuestionFormValues>([
      "questionText",
      "explanation",
      "imageUrl",
      "questionType",
      "answerOptions",
    ]);
    Object.entries(fieldErrors).forEach(([field, message]) => {
      if (field === "_general") return;
      if (validFields.has(field as keyof CreateQuestionFormValues)) {
        setError(field as keyof CreateQuestionFormValues, { message });
      }
    });
  }, [fieldErrors, setError]);

  const handleSubmit = useCallback(async () => {
    const text = form.getValues("questionText") ?? "";
    if (!text.trim()) {
      setError("questionText", { message: "Question text is required" });
      return;
    }

    if (questionType !== "short_answer") {
      if (options.length < 2) {
        setLocalOptionsError("At least 2 answer options are required");
        return;
      }
      const emptyOptions = options.filter((o) => !o.value.trim());
      if (emptyOptions.length > 0) {
        setLocalOptionsError("All answer options must have text");
        return;
      }
      const correctCount = options.filter((o) => o.isCorrect).length;
      if (questionType === "single_choice" || questionType === "true_false") {
        if (correctCount !== 1) {
          setLocalOptionsError("Please mark exactly 1 correct answer");
          return;
        }
      } else if (questionType === "multiple_choice") {
        if (correctCount < 1) {
          setLocalOptionsError("Please mark at least 1 correct answer");
          return;
        }
      }
    }
    setLocalOptionsError(null);

    const position = questionCount + 1;
    const trimmedExplanation = (form.getValues("explanation") ?? "").trim();
    const payload = {
      position,
      questionText: text.trim(),
      explanation: trimmedExplanation || null,
      imageUrl: (form.getValues("imageUrl") ?? "").trim() || undefined,
      questionType,
      answerOptions: options.map((opt, idx) => ({
        position: idx + 1,
        value: opt.value.trim(),
        isCorrect: opt.isCorrect,
        explanation: (opt.explanation ?? "").trim() || null,
      })),
    };

    try {
      await createQuestion(quizId, versionId, payload);
    } catch {
      // Error already surfaced via hookError/onError; prevent unhandled
      // promise rejection from bubbling into the form.
    }
  }, [
    createQuestion,
    form,
    options,
    questionCount,
    questionType,
    quizId,
    setError,
    versionId,
  ]);

  const handleQuestionTypeChange = useCallback((newType: QuestionType) => {
    setQuestionType(newType);
    setOptions(getDefaultOptions(newType));
    setLocalOptionsError(null);
  }, []);

  const handleOptionsChange = useCallback((newOptions: AnswerOption[]) => {
    setOptions(newOptions);
    setLocalOptionsError(null);
  }, []);

  const isSubmitDisabled = !isDraft || cooldownSeconds !== null || isSubmitting;
  const submitLabel = isSubmitting
    ? "Adding..."
    : cooldownSeconds !== null
      ? `Wait ${cooldownSeconds}s`
      : "Add Question";

  const questionTextError = errors.questionText?.message;
  const imageUrlError = errors.imageUrl?.message;
  const currentImageUrl = (form.watch("imageUrl") ?? "").trim() || null;

  return (
    <div
      className="rounded-lg border bg-card p-6"
      data-testid="single-question-form"
    >
      <h3 className="mb-6 text-lg font-semibold">
        Add a question to Version {versionNumber}
      </h3>

      <div className="space-y-6">
        {/* Question text */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="question-text" className="required">
              Question text
            </Label>
            <span className="text-xs text-muted-foreground">
              {(form.watch("questionText") ?? "").length}/{TEXT_MAX_LENGTH}
            </span>
          </div>
          <Textarea
            id="question-text"
            maxLength={TEXT_MAX_LENGTH}
            rows={3}
            disabled={isSubmitDisabled}
            placeholder="Enter your question..."
            className={questionTextError ? "border-destructive" : ""}
            aria-invalid={!!questionTextError}
            aria-describedby={
              questionTextError ? "question-text-error" : undefined
            }
            {...register("questionText", {
              onChange: () => {
                if (errors.questionText) form.clearErrors("questionText");
              },
            })}
          />
          {questionTextError ? (
            <p
              id="question-text-error"
              className="text-sm text-destructive"
              role="alert"
            >
              {questionTextError}
            </p>
          ) : null}
        </div>

        {/* Question image (optional) */}
        <StandaloneImageUpload
          id="question-image"
          label="Question image (optional)"
          description="Upload an optional image to display with this question. JPG, PNG, or WEBP up to 5 MB."
          purpose="quiz"
          previewUrl={currentImageUrl}
          onUploaded={(result) => {
            const url = result.url || deriveUrlClient(result.publicId, "quiz");
            form.setValue("imageUrl", url, { shouldValidate: true });
            form.clearErrors("imageUrl");
          }}
          onRemove={() => {
            form.setValue("imageUrl", "", { shouldValidate: true });
            form.clearErrors("imageUrl");
          }}
          disabled={isSubmitDisabled}
          error={imageUrlError}
          testIdPrefix="single-question-image-upload"
        />

        {/* Question type */}
        <div className="space-y-2">
          <Label>Question type</Label>
          <QuestionTypeSelect
            value={questionType}
            onChange={handleQuestionTypeChange}
            disabled={isSubmitDisabled}
          />
        </div>

        {/* Answer options */}
        <AnswerOptionsEditor
          options={options}
          questionType={questionType}
          onChange={handleOptionsChange}
          disabled={isSubmitDisabled}
          error={localOptionsError ?? undefined}
        />

        {/* Question-level explanation (optional) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="question-explanation">
              Overall explanation (optional)
            </Label>
            <span className="text-xs font-mono tabular-nums text-muted-foreground">
              {(form.watch("explanation") ?? "").length}/{EXPLANATION_MAX_LENGTH}
            </span>
          </div>
          <Textarea
            id="question-explanation"
            maxLength={EXPLANATION_MAX_LENGTH}
            rows={2}
            disabled={isSubmitDisabled}
            placeholder="Optional summary shown to learners after completing the quiz..."
            data-testid="single-question-explanation"
            {...register("explanation")}
          />
        </div>

        {/* Hook-level error (general) */}
        {hookError && !Object.keys(fieldErrors).length && (
          <p className="text-sm text-destructive" role="alert">
            {hookError.message}
          </p>
        )}

        {/* Submit button */}
        <div className="flex items-center justify-end gap-4 pt-4">
          {cooldownSeconds !== null && (
            <p className="text-sm text-muted-foreground">
              Rate limit: {cooldownSeconds}s remaining
            </p>
          )}
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitDisabled}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
});
