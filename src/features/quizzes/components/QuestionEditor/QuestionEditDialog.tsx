"use client";

import { memo, useCallback, useState } from "react";

import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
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
  const [imageUrl, setImageUrl] = useState(() => question?.imageUrl ?? "");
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
      imageUrl: imageUrl.trim() || undefined,
      questionType,
      answerOptions: options.map((opt, idx) => ({
        position: idx + 1,
        value: opt.value.trim(),
        isCorrect: opt.isCorrect,
      })),
    });
  }, [imageUrl, onSubmit, options, question, questionText, questionType]);

  return (
    <Dialog open={question !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Question #{question?.position ?? ""}</DialogTitle>
          <DialogDescription>
            Update the question prompt, optional image URL, and answer options.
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

          <div className="space-y-1.5">
            <Label htmlFor="edit-question-image">Image URL (optional)</Label>
            <Input
              id="edit-question-image"
              type="url"
              maxLength={2048}
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/image.png"
              disabled={isSubmitting}
            />
          </div>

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
