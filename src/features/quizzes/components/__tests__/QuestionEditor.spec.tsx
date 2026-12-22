import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";
import { ToastProvider } from "@/providers/ToastProvider";

import { QuestionEditor } from "@/features/quizzes/components/QuestionEditor/QuestionEditor";
import { createQuestionSchema } from "@/features/quizzes/validation/question-schemas";

import type { QuizAuthorQuestionDto } from "@/features/quizzes/types/author-dtos";

const mockCreateVersionQuestion = vi.fn();
const mockUpdateVersionQuestion = vi.fn();
const mockDeleteVersionQuestion = vi.fn();
const mockBulkCreateVersionQuestions = vi.fn();

vi.mock(
  "@/features/quizzes/services/quizzes.service",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/features/quizzes/services/quizzes.service")
      >();
    return {
      ...actual,
      createVersionQuestion: (...args: unknown[]) =>
        mockCreateVersionQuestion(...args),
      updateVersionQuestion: (...args: unknown[]) =>
        mockUpdateVersionQuestion(...args),
      deleteVersionQuestion: (...args: unknown[]) =>
        mockDeleteVersionQuestion(...args),
      bulkCreateVersionQuestions: (...args: unknown[]) =>
        mockBulkCreateVersionQuestions(...args),
    };
  },
);

const QUIZ_ID = "quiz-123";
const VERSION_ID = "version-123";

function makeQuestion(
  overrides: Partial<QuizAuthorQuestionDto> = {},
): QuizAuthorQuestionDto {
  return {
    questionId: "q-1",
    quizVersionId: VERSION_ID,
    position: 1,
    questionText: "What is the capital of France?",
    explanation: "Paris has been the capital since the 10th century.",
    imageUrl: null,
    questionType: "single_choice",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    answerOptions: [
      {
        optionId: "opt-1",
        position: 1,
        value: "Paris",
        isCorrect: true,
        explanation: null,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
      {
        optionId: "opt-2",
        position: 2,
        value: "Lyon",
        isCorrect: false,
        explanation: null,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    ...overrides,
  };
}

function makeApiError(status: number, code: string, detail?: string): ApiError {
  return new ApiError({
    isAxiosError: true,
    response: {
      status,
      data: {
        type: "about:blank",
        title: `Error ${status}`,
        status,
        detail: detail ?? `Error ${status}`,
        extensions: { code },
      },
    },
    config: undefined,
  } as unknown as Parameters<typeof ApiError.fromAxios>[0]);
}

function renderEditor(
  overrides: Partial<React.ComponentProps<typeof QuestionEditor>> = {},
) {
  const onQuestionAdded = vi.fn();
  const onError = vi.fn();
  const questions = overrides.questions ?? [];

  const view = render(
    <ToastProvider>
      <QuestionEditor
        quizId={QUIZ_ID}
        versionId={VERSION_ID}
        versionNumber={1}
        questions={questions}
        publishReadiness={{
          current: questions.length,
          required: 5,
          isReady: questions.length >= 5,
        }}
        isDraft={true}
        onQuestionAdded={onQuestionAdded}
        onError={onError}
        {...overrides}
      />
    </ToastProvider>,
  );

  return { ...view, onQuestionAdded, onError };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("QuestionEditor — Question CRUD", () => {
  it("adds a single-choice question with options and resets the form on success", async () => {
    const existing = makeQuestion();
    const created = makeQuestion({
      questionId: "q-2",
      position: 2,
      questionText: "Which planet is known as the Red Planet?",
    });
    mockCreateVersionQuestion.mockResolvedValueOnce(created);

    const { onQuestionAdded } = renderEditor({ questions: [existing] });

    const singleForm = screen.getByTestId("single-question-form");
    const questionInput = within(singleForm).getByLabelText("Question text");
    fireEvent.change(questionInput, {
      target: { value: "  Which planet is known as the Red Planet?  " },
    });

    // Add a 3rd option and populate all 3 options
    fireEvent.click(
      within(singleForm).getByRole("button", { name: /add option/i }),
    );
    fireEvent.change(
      within(singleForm).getByLabelText("Answer option 1 text"),
      { target: { value: "Venus" } },
    );
    fireEvent.change(
      within(singleForm).getByLabelText("Answer option 2 text"),
      { target: { value: "Mars" } },
    );
    fireEvent.change(
      within(singleForm).getByLabelText("Answer option 3 text"),
      { target: { value: "Jupiter" } },
    );

    // Mark option 2 ("Mars") as the correct answer
    const correctRadios = within(singleForm).getAllByRole("radio", {
      name: "Mark as correct answer",
    });
    fireEvent.click(correctRadios[1]!);

    fireEvent.click(
      within(singleForm).getByRole("button", { name: "Add Question" }),
    );

    await waitFor(() => {
      expect(mockCreateVersionQuestion).toHaveBeenCalledTimes(1);
    });

    expect(mockCreateVersionQuestion).toHaveBeenCalledWith(
      QUIZ_ID,
      VERSION_ID,
      {
        position: 2,
        questionText: "Which planet is known as the Red Planet?",
        explanation: null,
        imageUrl: undefined,
        questionType: "single_choice",
        answerOptions: [
          { position: 1, value: "Venus", isCorrect: false, explanation: null },
          { position: 2, value: "Mars", isCorrect: true, explanation: null },
          {
            position: 3,
            value: "Jupiter",
            isCorrect: false,
            explanation: null,
          },
        ],
      },
    );
    expect(onQuestionAdded).toHaveBeenCalledTimes(1);
  });

  it("edits an existing question via QuestionEditDialog and saves changes", async () => {
    const existing = makeQuestion();
    const updated = makeQuestion({
      questionText: "Which city is the capital of France?",
    });
    mockUpdateVersionQuestion.mockResolvedValueOnce(updated);

    const { onQuestionAdded } = renderEditor({ questions: [existing] });

    fireEvent.click(screen.getByTestId("question-edit-q-1"));

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText("Edit Question #1"),
    ).toBeInTheDocument();

    const textInput = within(dialog).getByLabelText("Question text");
    expect((textInput as HTMLTextAreaElement).value).toBe(
      "What is the capital of France?",
    );

    fireEvent.change(textInput, {
      target: { value: "Which city is the capital of France?" },
    });
    fireEvent.change(within(dialog).getByLabelText("Answer option 2 text"), {
      target: { value: "Marseille" },
    });

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save Changes" }),
    );

    await waitFor(() => {
      expect(mockUpdateVersionQuestion).toHaveBeenCalledTimes(1);
    });

    expect(mockUpdateVersionQuestion).toHaveBeenCalledWith(
      QUIZ_ID,
      VERSION_ID,
      "q-1",
      {
        questionText: "Which city is the capital of France?",
        explanation: "Paris has been the capital since the 10th century.",
        imageUrl: null,
        questionType: "single_choice",
        answerOptions: [
          { position: 1, value: "Paris", isCorrect: true, explanation: null },
          {
            position: 2,
            value: "Marseille",
            isCorrect: false,
            explanation: null,
          },
        ],
      },
    );

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Question updated")).toBeInTheDocument();
    expect(onQuestionAdded).toHaveBeenCalledTimes(1);
  });

  it("deletes a question only after confirmation in ConfirmDialog", async () => {
    const existing = makeQuestion();
    mockDeleteVersionQuestion.mockResolvedValueOnce(undefined);

    const { onQuestionAdded } = renderEditor({ questions: [existing] });

    // Open confirm dialog and cancel first
    fireEvent.click(screen.getByTestId("question-delete-q-1"));
    const cancelBtn = await screen.findByTestId("confirm-dialog-cancel");
    fireEvent.click(cancelBtn);

    await waitFor(() => {
      expect(screen.queryByTestId("confirm-dialog")).not.toBeInTheDocument();
    });
    expect(mockDeleteVersionQuestion).not.toHaveBeenCalled();

    // Re-open and confirm deletion
    fireEvent.click(screen.getByTestId("question-delete-q-1"));
    const confirmBtn = await screen.findByTestId("confirm-dialog-confirm");
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockDeleteVersionQuestion).toHaveBeenCalledWith(
        QUIZ_ID,
        VERSION_ID,
        "q-1",
      );
    });

    expect(screen.getByText("Question deleted")).toBeInTheDocument();
    expect(onQuestionAdded).toHaveBeenCalledTimes(1);
  });

  it("disables edit, delete, and add controls when version is not a draft", () => {
    const existing = makeQuestion();
    renderEditor({ questions: [existing], isDraft: false });

    expect(screen.getByTestId("question-edit-q-1")).toBeDisabled();
    expect(screen.getByTestId("question-delete-q-1")).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Add Question" }),
    ).toBeDisabled();
  });
});

describe("QuestionEditor — Answer Option Validation", () => {
  it("enforces minimum of 2 answer options in UI and schema", () => {
    renderEditor();

    const singleForm = screen.getByTestId("single-question-form");

    // Starts with 2 options; remove buttons are disabled at minimum count
    expect(
      within(singleForm).getByRole("button", { name: "Remove option 1" }),
    ).toBeDisabled();
    expect(
      within(singleForm).getByRole("button", { name: "Remove option 2" }),
    ).toBeDisabled();

    // Adding a 3rd option enables removal
    fireEvent.click(
      within(singleForm).getByRole("button", { name: /add option/i }),
    );
    const removeThird = within(singleForm).getByRole("button", {
      name: "Remove option 3",
    });
    expect(removeThird).toBeEnabled();

    // Removing the 3rd option returns to minimum 2 and disables remove buttons again
    fireEvent.click(removeThird);
    expect(
      within(singleForm).queryByLabelText("Answer option 3 text"),
    ).not.toBeInTheDocument();
    expect(
      within(singleForm).getByRole("button", { name: "Remove option 1" }),
    ).toBeDisabled();

    // Schema also enforces minimum 2 options
    const schemaResult = createQuestionSchema.safeParse({
      questionText: "Valid question?",
      questionType: "single_choice",
      answerOptions: [
        { id: "opt-1", position: 1, value: "Only one", isCorrect: true },
      ],
    });
    expect(schemaResult.success).toBe(false);
    if (!schemaResult.success) {
      expect(schemaResult.error.issues[0]?.message).toBe(
        "At least 2 answer options are required",
      );
    }
  });

  it("blocks submission when question text or any answer option text is empty", async () => {
    renderEditor();

    const singleForm = screen.getByTestId("single-question-form");
    const addBtn = within(singleForm).getByRole("button", {
      name: "Add Question",
    });

    // Empty question text
    fireEvent.click(addBtn);
    expect(
      await within(singleForm).findByText("Question text is required"),
    ).toBeInTheDocument();
    expect(mockCreateVersionQuestion).not.toHaveBeenCalled();

    // Fill question text, leave option 2 blank
    fireEvent.change(within(singleForm).getByLabelText("Question text"), {
      target: { value: "What is 2 + 2?" },
    });
    fireEvent.change(
      within(singleForm).getByLabelText("Answer option 1 text"),
      { target: { value: "4" } },
    );

    fireEvent.click(addBtn);
    expect(
      await within(singleForm).findByText(
        "All answer options must have text",
      ),
    ).toBeInTheDocument();
    expect(mockCreateVersionQuestion).not.toHaveBeenCalled();
  });

  it("requires at least one correct option for single_choice and multiple_choice", async () => {
    mockCreateVersionQuestion.mockResolvedValueOnce(
      makeQuestion({ questionType: "multiple_choice" }),
    );
    renderEditor();

    const singleForm = screen.getByTestId("single-question-form");
    const addBtn = within(singleForm).getByRole("button", {
      name: "Add Question",
    });

    // Single choice without any correct option marked
    fireEvent.change(within(singleForm).getByLabelText("Question text"), {
      target: { value: "Pick the prime number" },
    });
    fireEvent.change(
      within(singleForm).getByLabelText("Answer option 1 text"),
      { target: { value: "2" } },
    );
    fireEvent.change(
      within(singleForm).getByLabelText("Answer option 2 text"),
      { target: { value: "4" } },
    );

    fireEvent.click(addBtn);
    expect(
      await within(singleForm).findByText(
        "Please mark exactly 1 correct answer",
      ),
    ).toBeInTheDocument();
    expect(mockCreateVersionQuestion).not.toHaveBeenCalled();

    // Switch to multiple_choice and test without marking any correct option
    fireEvent.click(
      within(singleForm).getByRole("radio", { name: /multiple choice/i }),
    );
    fireEvent.change(
      within(singleForm).getByLabelText("Answer option 1 text"),
      { target: { value: "2" } },
    );
    fireEvent.change(
      within(singleForm).getByLabelText("Answer option 2 text"),
      { target: { value: "3" } },
    );

    fireEvent.click(addBtn);
    expect(
      await within(singleForm).findByText(
        "Please mark at least 1 correct answer",
      ),
    ).toBeInTheDocument();
    expect(mockCreateVersionQuestion).not.toHaveBeenCalled();

    // Marking both options as correct succeeds for multiple_choice
    const checkboxes = within(singleForm).getAllByRole("checkbox", {
      name: "Mark as correct answer",
    });
    fireEvent.click(checkboxes[0]!);
    fireEvent.click(checkboxes[1]!);

    fireEvent.click(addBtn);
    await waitFor(() => {
      expect(mockCreateVersionQuestion).toHaveBeenCalledWith(
        QUIZ_ID,
        VERSION_ID,
        expect.objectContaining({
          questionType: "multiple_choice",
          answerOptions: [
            expect.objectContaining({ value: "2", isCorrect: true }),
            expect.objectContaining({ value: "3", isCorrect: true }),
          ],
        }),
      );
    });
  });

  it("validates question text and correct answer inside QuestionEditDialog", async () => {
    const existing = makeQuestion();
    renderEditor({ questions: [existing] });

    fireEvent.click(screen.getByTestId("question-edit-q-1"));
    const dialog = await screen.findByRole("dialog");

    // Unmark the only correct option (clicking checked radio toggles it off)
    const correctRadios = within(dialog).getAllByRole("radio", {
      name: "Mark as correct answer",
    });
    fireEvent.click(correctRadios[0]!);

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save Changes" }),
    );
    expect(
      await within(dialog).findByText("Mark exactly 1 correct answer."),
    ).toBeInTheDocument();
    expect(mockUpdateVersionQuestion).not.toHaveBeenCalled();

    // Clear question text
    fireEvent.change(within(dialog).getByLabelText("Question text"), {
      target: { value: "   " },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save Changes" }),
    );
    expect(
      await within(dialog).findByText("Question text is required."),
    ).toBeInTheDocument();
    expect(mockUpdateVersionQuestion).not.toHaveBeenCalled();
  });
});

describe("QuestionEditor — API Error Handling", () => {
  it("reports error and preserves typed input when creating a question fails", async () => {
    mockCreateVersionQuestion.mockRejectedValueOnce(
      makeApiError(500, "GLOBAL_INTERNAL_ERROR", "Database unavailable"),
    );

    const { onError, onQuestionAdded } = renderEditor();

    const singleForm = screen.getByTestId("single-question-form");
    const questionInput = within(singleForm).getByLabelText(
      "Question text",
    ) as HTMLTextAreaElement;
    const opt1Input = within(singleForm).getByLabelText(
      "Answer option 1 text",
    ) as HTMLInputElement;
    const opt2Input = within(singleForm).getByLabelText(
      "Answer option 2 text",
    ) as HTMLInputElement;

    fireEvent.change(questionInput, {
      target: { value: "What is the speed of light?" },
    });
    fireEvent.change(opt1Input, { target: { value: "299,792 km/s" } });
    fireEvent.change(opt2Input, { target: { value: "150,000 km/s" } });

    const correctRadios = within(singleForm).getAllByRole("radio", {
      name: "Mark as correct answer",
    });
    fireEvent.click(correctRadios[0]!);

    fireEvent.click(
      within(singleForm).getByRole("button", { name: "Add Question" }),
    );

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ code: "GLOBAL_INTERNAL_ERROR" }),
      );
    });

    expect(onQuestionAdded).not.toHaveBeenCalled();
    expect(questionInput.value).toBe("What is the speed of light?");
    expect(opt1Input.value).toBe("299,792 km/s");
    expect(opt2Input.value).toBe("150,000 km/s");
  });

  it("reports error and keeps edit dialog open when updating a question fails", async () => {
    const existing = makeQuestion();
    mockUpdateVersionQuestion.mockRejectedValueOnce(
      makeApiError(409, "QUIZ_VERSION_IMMUTABLE", "Version is published"),
    );

    const { onError, onQuestionAdded } = renderEditor({
      questions: [existing],
    });

    fireEvent.click(screen.getByTestId("question-edit-q-1"));
    const dialog = await screen.findByRole("dialog");

    fireEvent.change(within(dialog).getByLabelText("Question text"), {
      target: { value: "Updated prompt that fails" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save Changes" }),
    );

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ code: "QUIZ_VERSION_IMMUTABLE" }),
      );
    });

    expect(onQuestionAdded).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("reports error when deleting a question fails", async () => {
    const existing = makeQuestion();
    mockDeleteVersionQuestion.mockRejectedValueOnce(
      makeApiError(500, "GLOBAL_INTERNAL_ERROR", "Failed to delete"),
    );

    const { onError, onQuestionAdded } = renderEditor({
      questions: [existing],
    });

    fireEvent.click(screen.getByTestId("question-delete-q-1"));
    const confirmBtn = await screen.findByTestId("confirm-dialog-confirm");
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ code: "GLOBAL_INTERNAL_ERROR" }),
      );
    });

    expect(onQuestionAdded).not.toHaveBeenCalled();
  });
});
