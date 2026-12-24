"use client";

import { memo, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ArrowLeft, Clock, Compass, Sparkles } from "lucide-react";

import { quizCreateFormSchema, useQuizForm } from "@/lib/forms";
import { useDraftAutoSave } from "@/lib/forms/useDraftAutoSave";
import { useUnsavedChangesGuard } from "@/lib/forms/useUnsavedChangesGuard";
import { useToast } from "@/providers/ToastProvider";

import { PAGE_GUTTER_CLASS } from "@/shared/layout/constants";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { useCategoriesRanked } from "@/features/categories";
import {
  CREATE_QUIZ_FORM_DEFAULT_VALUES,
  CreateQuizForm,
} from "@/features/quizzes/components/CreateQuizForm";

import { DraftBanner } from "@/components/primitives/form/DraftBanner";

export const CreateQuizPage = memo(function CreateQuizPage() {
  const router = useRouter();
  const toast = useToast();
  const { currentUserId } = useAuthSession();
  const sessionId = currentUserId ?? "anonymous";

  const { categories, isLoading: isLoadingCategories } = useCategoriesRanked({
    limit: 50,
  });

  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: c.categoryId,
        label: c.name,
      })),
    [categories],
  );

  const formState = useQuizForm({
    schema: quizCreateFormSchema,
    defaultValues: CREATE_QUIZ_FORM_DEFAULT_VALUES,
    formId: "quiz-create",
  });

  const { form } = formState;

  const draft = useDraftAutoSave({
    form,
    formId: "quiz-create",
    userId: sessionId,
    intervalMs: 5_000,
  });

  useUnsavedChangesGuard({
    isDirty: formState.isDirty,
    thresholdMs: 5_000,
  });

  const handleSuccess = useCallback(
    (quizId: string) => {
      draft.clearOnSubmit();
      toast.success(
        "Quiz draft created",
        "You can now add questions and publish your quiz.",
      );
      router.push(`/my-quizzes/${quizId}/edit`);
    },
    [draft, router, toast],
  );

  const isLoadingOptions = isLoadingCategories;

  return (
    <div className="min-h-screen bg-background" data-testid="create-quiz-page">
      {/* Authoritative Studio Header */}
      <header className="border-b-2 border-border bg-card bg-editorial-grid">
        <div className={`${PAGE_GUTTER_CLASS} py-6`}>
          {/* Breadcrumb / Back Navigation */}
          <div className="flex items-center gap-2 mb-3">
            <Link
              href="/my-quizzes"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-card px-3 py-1 text-xs font-bold text-foreground brutal-shadow-xs transition-colors hover:bg-brutal-yellow hover:text-sidebar-accent-foreground group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Return to My Quizzes dashboard"
            >
              <ArrowLeft
                className="h-3.5 w-3.5"
                aria-hidden="true"
              />
              <span>Back to My Quizzes</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs">
                <Sparkles className="h-6 w-6 stroke-[2.25]" aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                  Create New Quiz
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              {draft.savedAt ? (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-brutal-yellow-soft px-3.5 py-1 font-mono text-xs font-bold text-foreground brutal-shadow-xs"
                  data-testid="draft-status-pill"
                >
                  <Clock
                    className="h-3.5 w-3.5 text-brand"
                    aria-hidden="true"
                  />
                  <span>Draft auto-saving enabled</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-accent px-3.5 py-1 text-xs font-bold text-foreground brutal-shadow-xs">
                  <Compass
                    className="h-3.5 w-3.5 text-brand"
                    aria-hidden="true"
                  />
                  <span>New Creation</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Studio Deck */}
      <main className={`${PAGE_GUTTER_CLASS} py-6 md:py-8 space-y-6`}>
        {/* Restore-from-draft CTA */}
        <DraftBanner
          savedAt={draft.savedAt}
          restore={draft.restore}
          dismiss={draft.dismiss}
          showRestorePrompt={!formState.isDirty}
        />

        <CreateQuizForm
          form={form}
          onSuccess={handleSuccess}
          isLoadingOptions={isLoadingOptions}
          categoryOptions={categoryOptions}
        />
      </main>
    </div>
  );
});
