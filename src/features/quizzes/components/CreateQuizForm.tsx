"use client";

import { memo, useCallback } from "react";

import {
  BookOpen,
  FolderTree,
  Image as ImageIcon,
  Rocket,
  SlidersHorizontal,
} from "lucide-react";
import { FormProvider } from "react-hook-form";

import { quizCreateFormSchema, type QuizCreateFormValues } from "@/lib/forms";
import { isApiError } from "@/lib/api";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { QuizSlugField } from "@/features/quizzes/components/QuizSlugField";
import { useCreateQuiz } from "@/features/quizzes/hooks/useCreateQuiz";

import { FormErrorBanner } from "@/components/primitives/form/FormErrorBanner";
import { ImageUploadField } from "@/features/uploads/components/ImageUploadField";
import { RichTextArea } from "@/components/primitives/form/RichTextArea";
import { TextField } from "@/components/primitives/form/TextField";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";

import {
  AcknowledgementsField,
  CategoryField,
  DURATION_PRESETS,
  QuizSettingsSection,
  SubmitSection,
  formatDurationSummary,
} from "./CreateQuizFormSections";

import type { UseFormReturn } from "react-hook-form";
import type { z } from "zod";

export { DURATION_PRESETS, formatDurationSummary };

export const CREATE_QUIZ_FORM_DEFAULT_VALUES: QuizCreateFormValues = {
  title: "",
  description: null,
  slug: null,
  requirements: null,
  imagePublicId: null,
  isFeatured: null,
  isHidden: null,
  categoryId: null,
  initialVersion: {
    difficulty: "medium",
    durationMs: 60000,
    passingScorePercent: 70,
    rewardXp: 100,
  },
  acknowledgements: false,
};

export interface CreateQuizFormProps {
  form: UseFormReturn<QuizCreateFormValues>;

  onSuccess?: (quizId: string, slug: string) => void;

  isLoadingOptions?: boolean;

  categoryOptions?: Array<{ value: string; label: string }>;
}

function extractFirstErrorMessage(errors: Record<string, unknown>): string | null {
  for (const value of Object.values(errors)) {
    if (!value || typeof value !== "object") continue;
    if ("message" in value && typeof value.message === "string" && value.message.trim()) {
      return value.message;
    }
    const nested = extractFirstErrorMessage(value as Record<string, unknown>);
    if (nested) return nested;
  }
  return null;
}

export const CreateQuizForm = memo(function CreateQuizForm({
  form,
  onSuccess,
  isLoadingOptions = false,
  categoryOptions = [],
}: CreateQuizFormProps) {
  const toast = useToast();
  const createQuiz = useCreateQuiz({
    onSuccess:
      onSuccess != null
        ? (result) => {
            onSuccess(result.id, result.slug);
          }
        : undefined,
  });

  const handleSubmit = useCallback(async () => {
    if (!form.getValues("acknowledgements")) {
      const message =
        "Please confirm that you have reviewed the settings before creating the draft.";
      form.setError("acknowledgements", {
        type: "manual",
        message,
      });
      toast.push({
        title: "Cannot create draft",
        body: message,
        durationMs: 4000,
        variant: "warning",
      });
      return;
    }

    const valid = await form.trigger();
    if (!valid) {
      const firstMessage =
        extractFirstErrorMessage(
          form.formState.errors as Record<string, unknown>,
        ) ?? "Please fix the highlighted form fields before creating the draft.";
      toast.push({
        title: "Cannot create draft",
        body: firstMessage,
        durationMs: 5000,
        variant: "warning",
      });
      return;
    }

    const values = form.getValues();

    try {
      await createQuiz.submit(values, {
        skipAcknowledgements: true,
      });
    } catch (err: unknown) {
      if (isApiError(err) && err.code === "QUIZ_SLUG_CONFLICT") {
        toast.push({
          title: "Slug already taken",
          body: "Please choose a different URL slug for your quiz.",
          durationMs: 5000,
          variant: "error",
        });
      } else {
        pushErrorToast(toast, err, "Quiz creation failed");
      }
    }
  }, [form, createQuiz, toast]);

  const isSubmitting = form.formState.isSubmitting || createQuiz.isSubmitting;

  const bannerError = (() => {
    if (createQuiz.error) {
      const code = createQuiz.error.code;

      if (code === "QUIZ_SLUG_CONFLICT") return null;
      return {
        title: "Quiz creation failed",
        body:
          code === "GLOBAL_RATE_LIMITED"
            ? "Slow down — try again in a minute."
            : "Something went wrong. Please try again.",
        code,
      };
    }
    return null;
  })();

  return (
    <FormProvider {...form}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmit();
        }}
        noValidate
        className="space-y-6"
      >
        {bannerError ? (
          <FormErrorBanner
            lastError={bannerError}
            onDismiss={() => createQuiz.resetError()}
          />
        ) : null}

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Card className="border-border/60 bg-card/60 shadow-xs backdrop-blur-xs">
              <CardHeader className="border-b border-border/40 px-6 pb-4 pt-6">
                <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight sm:text-lg">
                  <BookOpen className="h-5 w-5 text-brand" aria-hidden="true" />
                  <span>Quiz Identity & Details</span>
                </CardTitle>
                <CardDescription className="mt-1 text-xs text-muted-foreground">
                  The essential title, slug, and description players see in the
                  catalog.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 p-6">
                <TextField<z.ZodType<QuizCreateFormValues>>
                  name="title"
                  label="Quiz Title"
                  placeholder="e.g. World History Masters"
                  required
                />

                <QuizSlugField<z.ZodType<QuizCreateFormValues>>
                  name="slug"
                  description="Optional. If left blank, a slug is auto-generated from the title."
                  placeholder="my-quiz-slug"
                />

                <RichTextArea<z.ZodType<QuizCreateFormValues>>
                  name="description"
                  label="Description"
                  description="Optional. Supports markdown formatting."
                  placeholder="Describe what this quiz covers and why players should challenge themselves…"
                  maxLength={2000}
                />
              </CardContent>
            </Card>

            <Card className="border-border/60 bg-card/60 shadow-xs backdrop-blur-xs">
              <CardHeader className="border-b border-border/40 px-6 pb-4 pt-6">
                <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight sm:text-lg">
                  <FolderTree className="h-5 w-5 text-brand" aria-hidden="true" />
                  <span>Discovery & Categorization</span>
                </CardTitle>
                <CardDescription className="mt-1 text-xs text-muted-foreground">
                  Categorize your quiz to help learners find it.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 p-6">
                <CategoryField
                  isLoading={isLoadingOptions}
                  categoryOptions={categoryOptions}
                  disabled={isSubmitting}
                />
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <Card className="border-border/60 bg-card/60 shadow-xs backdrop-blur-xs">
              <CardHeader className="border-b border-border/40 px-6 pb-4 pt-6">
                <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
                  <ImageIcon
                    className="h-5 w-5 text-brand"
                    aria-hidden="true"
                  />
                  <span>Cover Media</span>
                </CardTitle>
                <CardDescription className="mt-1 text-xs text-muted-foreground">
                  Visual showcase image for the quiz catalog card.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 p-6">
                <ImageUploadField<z.ZodType<QuizCreateFormValues>>
                  name="imagePublicId"
                  label="Cover Image"
                  description="Recommended: 1200×630px (16:9), max 8 MB. PNG, JPG, or WEBP."
                  purpose="quiz"
                />
              </CardContent>
            </Card>

            <Card className="border-border/60 bg-card/60 shadow-xs backdrop-blur-xs">
              <CardHeader className="border-b border-border/40 px-6 pb-4 pt-6">
                <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
                  <SlidersHorizontal
                    className="h-5 w-5 text-brand"
                    aria-hidden="true"
                  />
                  <span>Gameplay Rules & XP</span>
                </CardTitle>
                <CardDescription className="mt-1 text-xs text-muted-foreground">
                  Set difficulty tier, time limit, and completion rewards.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <QuizSettingsSection disabled={isSubmitting} />
              </CardContent>
            </Card>
          </div>
        </div>

        <Card className="border-border/60 bg-card/60 shadow-xs ring-1 ring-brand/10 backdrop-blur-xs">
          <CardHeader className="border-b border-border/40 px-6 pb-4 pt-6">
            <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
              <Rocket className="h-5 w-5 text-brand" aria-hidden="true" />
              <span>Finalize & Create</span>
            </CardTitle>
            <CardDescription className="mt-1 text-xs text-muted-foreground">
              Confirm settings to initialize the draft and start adding
              questions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 p-6">
            <AcknowledgementsField disabled={isSubmitting} />
            <div className="border-t border-border/40 pt-4">
              <SubmitSection isSubmitting={isSubmitting} />
            </div>
            <div className="border-t border-border/40 pt-3 text-xs text-muted-foreground">
              <p className="mb-0.5 font-semibold text-foreground">
                What happens next?
              </p>
              <p>
                Saving this draft unlocks the Question Studio, where you can
                author questions, set multiple choice answers, and publish.
              </p>
            </div>
          </CardContent>
        </Card>
      </form>
    </FormProvider>
  );
});

export { quizCreateFormSchema };
export type { QuizCreateFormValues };
