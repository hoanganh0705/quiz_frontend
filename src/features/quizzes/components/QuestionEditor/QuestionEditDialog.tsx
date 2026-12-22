"use client";

import { memo, useCallback, useState } from "react";

import { Loader2 } from "lucide-react";

import { deriveUrlClient } from "@/lib/storage/public-id-pattern";

import { StandaloneImageUpload } from "@/features/uploads/components/StandaloneImageUpload";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";

import { AnswerOptionsEditor, type AnswerOption } from "./AnswerOptionsEditor";
import { QuestionTypeSelect } from "./QuestionTypeSelect";

import type {
  CreateQuestionDto,
  QuestionType,
  QuizAuthorQuestionDto,
} from "@/features/quizzes/types/author-dtos";

export interface QuestionEditDialogProps {
  question: QuizAuthorQuestionDto | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (
    questionId: string,
    payload: Omit<CreateQuestionDto, "position">,
  ) => Promise<void>;
}

function toAnswerOptions(question: QuizAuthorQuestionDto): AnswerOption[] {
  return [...question.answerOptions]
    .sort((a, b) => a.position - b.position)
    .map((opt) => ({
      id: opt.optionId || crypto.randomUUID(),
      position: opt.position,
      value: opt.value,
      isCorrect: opt.isCorrect,
      explanation: opt.explanation ?? "",
    }));
}

export const QuestionEditDialog = memo(function QuestionEditDialog({
  question,
  isSubmitting,
  onClose,
  onSubmit,
}: QuestionEditDialogProps): React.ReactElement {
  const [questionText, setQuestionText] = useState(
    () => question?.questionText ?? "",
  );
  const [explanation, setExplanation] = useState(
    () => question?.explanation ?? "",
  );
  const [imageUrl, setImageUrl] = useState<string | null>(
    () => question?.imageUrl ?? null,
  );
  const [questionType, setQuestionType] = useState<QuestionType>(
    () => question?.questionType ?? "single_choice",
  );
  const [options, setOptions] = useState<AnswerOption[]>(() =>
    question ? toAnswerOptions(question) : [],
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSave = useCallback(async () => {
    if (!question) return;

    const trimmedText = questionText.trim();
    if (!trimmedText) {
      setErrorMessage("Question text is required.");
      return;
    }

    if (options.length < 2) {
      setErrorMessage("At least 2 answer options are required.");
      return;
    }

    if (options.some((opt) => !opt.value.trim())) {
      setErrorMessage("All answer options must have text.");
      return;
    }

    const correctCount = options.filter((opt) => opt.isCorrect).length;
    if (correctCount !== 1) {
      setErrorMessage("Mark exactly 1 correct answer.");
      return;
    }

    setErrorMessage(null);
    await onSubmit(question.questionId, {
      questionText: trimmedText,
      explanation: explanation.trim() || null,
      imageUrl: imageUrl ? imageUrl.trim() : null,
      questionType,
      answerOptions: options.map((opt, idx) => ({
        position: idx + 1,
        value: opt.value.trim(),
        isCorrect: opt.isCorrect,
        explanation: (opt.explanation ?? "").trim() || null,
      })),
    });
  }, [
    explanation,
    imageUrl,
    onSubmit,
    options,
    question,
    questionText,
    questionType,
  ]);

  return (
    <Dialog open={question !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Question #{question?.position ?? ""}</DialogTitle>
          <DialogDescription>
            Update the question prompt, optional image, and answer options.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="edit-question-text">Question text</Label>
            <Textarea
              id="edit-question-text"
              rows={3}
              maxLength={1000}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <StandaloneImageUpload
            id="edit-question-image"
            label="Question image (optional)"
            description="Upload or replace the image for this question. JPG, PNG, or WEBP up to 5 MB."
            purpose="quiz"
            previewUrl={imageUrl}
            onUploaded={(result) => {
              const url =
                result.url || deriveUrlClient(result.publicId, "quiz");
              setImageUrl(url);
            }}
            onRemove={() => setImageUrl(null)}
            disabled={isSubmitting}
            testIdPrefix="edit-question-image-upload"
          />

          <QuestionTypeSelect
            value={questionType}
            onChange={(nextType) => setQuestionType(nextType)}
            disabled={isSubmitting}
          />

          <AnswerOptionsEditor
            questionType={questionType}
            options={options}
            onChange={setOptions}
            disabled={isSubmitting}
          />

          <div className="space-y-1.5">
            <Label htmlFor="edit-question-explanation">
              Overall explanation (optional)
            </Label>
            <Textarea
              id="edit-question-explanation"
              rows={2}
              maxLength={2000}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Optional summary shown to learners after completing the quiz..."
              disabled={isSubmitting}
              data-testid="edit-question-explanation"
            />
          </div>

          {errorMessage && (
            <p className="text-sm text-destructive" role="alert">
              {errorMessage}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="button" onClick={() => void handleSave()} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Saving…
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});
