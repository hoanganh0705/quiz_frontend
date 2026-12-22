"use client";

import { memo, useCallback, useEffect, useState } from "react";

import { Image as ImageIcon } from "lucide-react";

import { deriveUrlClient } from "@/lib/storage/public-id-pattern";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { useUpdateQuiz } from "@/features/quizzes/hooks/useUpdateQuiz";
import { StandaloneImageUpload } from "@/features/uploads/components/StandaloneImageUpload";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";

import type { UploadFileResponse } from "@/features/uploads/services/uploads.service";

export interface QuizCoverImageCardProps {
  quizId: string;
  initialImageUrl: string | null;
  disabled?: boolean;
}

export const QuizCoverImageCard = memo(function QuizCoverImageCard({
  quizId,
  initialImageUrl,
  disabled = false,
}: QuizCoverImageCardProps): React.ReactElement {
  const toast = useToast();
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialImageUrl);

  useEffect(() => {
    setPreviewUrl(initialImageUrl);
  }, [initialImageUrl]);

  const { update, isUpdating } = useUpdateQuiz();

  const handleUploaded = useCallback(
    async (result: UploadFileResponse) => {
      const previousUrl = previewUrl;
      const nextUrl = result.url || deriveUrlClient(result.publicId, "quiz");
      setPreviewUrl(nextUrl);

      try {
        await update(quizId, { imagePublicId: result.publicId });
        toast.success(
          "Cover image updated",
          "Your quiz cover image has been saved.",
        );
      } catch (err: unknown) {
        setPreviewUrl(previousUrl);
        pushErrorToast(toast, err, "Could not update cover image");
      }
    },
    [previewUrl, quizId, toast, update],
  );

  const handleRemove = useCallback(async () => {
    const previousUrl = previewUrl;
    setPreviewUrl(null);

    try {
      await update(quizId, { imagePublicId: null });
      toast.success(
        "Cover image removed",
        "Your quiz cover image has been cleared.",
      );
    } catch (err: unknown) {
      setPreviewUrl(previousUrl);
      pushErrorToast(toast, err, "Could not remove cover image");
    }
  }, [previewUrl, quizId, toast, update]);

  return (
    <Card
      className="border-border/60 bg-card/60 shadow-xs"
      data-testid="quiz-cover-image-card"
    >
      <CardHeader className="border-b border-border/40 px-6 pb-4 pt-5">
        <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
          <ImageIcon className="h-4 w-4 text-brand" aria-hidden="true" />
          <span>Cover Image</span>
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Update the catalog cover image for this quiz. Changes save
          automatically.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6">
        <StandaloneImageUpload
          id="edit-quiz-cover-image"
          label="Quiz Cover Image"
          description="Recommended: 1200×630px (16:9). PNG, JPG, or WEBP up to 5 MB."
          purpose="quiz"
          previewUrl={previewUrl}
          onUploaded={(result) => void handleUploaded(result)}
          onRemove={() => void handleRemove()}
          disabled={disabled || isUpdating}
          testIdPrefix="quiz-edit-cover-upload"
        />
      </CardContent>
    </Card>
  );
});
