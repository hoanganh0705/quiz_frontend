export { useQuizForm } from "./useQuizForm";
export type {
  BulkError,
  UseQuizFormMode,
  UseQuizFormOptions,
  UseQuizFormReturn,
} from "./useQuizForm";

export {
  TAG_SLUG_REGEX,
  isValidTagSlug,
  tagSlugSchema,
  TAG_SLUG_INVALID_COPY,
} from "./regex";
export type { TagSlug } from "./regex";

export { useDraftAutoSave } from "./useDraftAutoSave";
export type {
  DraftStorage,
  DraftSnapshot,
  UseDraftAutoSaveOptions,
  UseDraftAutoSaveReturn,
} from "./useDraftAutoSave";

export {
  useUnsavedChangesGuard,
  DEFAULT_THRESHOLD_MS as DEFAULT_UNSAVED_CHANGES_THRESHOLD_MS,
} from "./useUnsavedChangesGuard";
export type {
  UseUnsavedChangesGuardOptions,
  UseUnsavedChangesGuardReturn,
} from "./useUnsavedChangesGuard";

export {
  initialQuizVersionFormSchema,
  quizCreateFormSchema,
  reviewFormSchema,
  updateMyProfileSchema,
} from "./presets";
export type {
  InitialQuizVersionFormValues,
  QuizCreateFormValues,
  ReviewFormValues,
  UpdateMyProfileFormValues,
} from "./presets";
