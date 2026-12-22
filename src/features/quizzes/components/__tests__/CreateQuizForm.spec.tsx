import { zodResolver } from "@hookform/resolvers/zod";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";
import { ToastProvider } from "@/providers/ToastProvider";

import {
  CREATE_QUIZ_FORM_DEFAULT_VALUES,
  CreateQuizForm,
  formatDurationSummary,
  quizCreateFormSchema,
  type QuizCreateFormValues,
} from "../CreateQuizForm";

const mockCreateQuiz = vi.fn();
const mockCheckSlug = vi.fn();
const mockResetSlug = vi.fn();

vi.mock("@/features/quizzes/services/quizzes.service", () => ({
  createQuiz: (...args: unknown[]) => mockCreateQuiz(...args),
}));

vi.mock("@/features/quizzes/hooks/useCheckQuizSlug", () => ({
  useCheckQuizSlug: () => ({
    available: null,
    isChecking: false,
    error: null,
    check: mockCheckSlug,
    reset: mockResetSlug,
  }),
}));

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

function TestWrapper({
  defaultValues = CREATE_QUIZ_FORM_DEFAULT_VALUES,
  onSuccess,
}: {
  defaultValues?: Partial<QuizCreateFormValues>;
  onSuccess?: (quizId: string, slug: string) => void;
}) {
  const form = useForm<QuizCreateFormValues>({
    resolver: zodResolver(quizCreateFormSchema),
    defaultValues: {
      ...CREATE_QUIZ_FORM_DEFAULT_VALUES,
      ...defaultValues,
      initialVersion: {
        ...CREATE_QUIZ_FORM_DEFAULT_VALUES.initialVersion,
        ...(defaultValues.initialVersion ?? {}),
      },
    },
  });

  return (
    <ToastProvider>
      <div>
        <CreateQuizForm form={form} onSuccess={onSuccess} />
        <div data-testid="form-duration-ms">
          {form.watch("initialVersion.durationMs")}
        </div>
        <div data-testid="form-acknowledgements">
          {String(form.watch("acknowledgements"))}
        </div>
      </div>
    </ToastProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("formatDurationSummary", () => {
  it("formats seconds correctly across tiers", () => {
    expect(formatDurationSummary(0)).toBe("0s");
    expect(formatDurationSummary(-5)).toBe("0s");
    expect(formatDurationSummary(45)).toBe("45s");
    expect(formatDurationSummary(60)).toBe("1 min (60s)");
    expect(formatDurationSummary(90)).toBe("1m 30s (90s)");
    expect(formatDurationSummary(180)).toBe("3 min (180s)");
    expect(formatDurationSummary(300)).toBe("5 min (300s)");
    expect(formatDurationSummary(600)).toBe("10 min (600s)");
    expect(formatDurationSummary(900)).toBe("15 min (900s)");
  });
});

describe("CreateQuizForm — Time Limit & Presets", () => {
  it("renders with duration in seconds (60s) by default with active 1m preset", () => {
    render(<TestWrapper />);

    const durationInput = screen.getByLabelText("Time Limit") as HTMLInputElement;
    expect(durationInput.value).toBe("60");
    expect(screen.getByText("1 min (60s)")).toBeInTheDocument();
    expect(screen.getByText("s")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Choose a quick preset or enter custom seconds (e.g. 60s = 1 min).",
      ),
    ).toBeInTheDocument();

    // Check 1m preset is selected (has brand background)
    const btn1m = screen.getByRole("button", { name: "1m" });
    expect(btn1m).toHaveClass("bg-brand");

    const btn3m = screen.getByRole("button", { name: "3m" });
    expect(btn3m).not.toHaveClass("bg-brand");
  });

  it("updates duration input and form state when clicking a preset", () => {
    render(<TestWrapper />);

    const durationInput = screen.getByLabelText("Time Limit") as HTMLInputElement;
    const btn3m = screen.getByRole("button", { name: "3m" });
    const btn1m = screen.getByRole("button", { name: "1m" });

    // Click 3m preset
    fireEvent.click(btn3m);

    expect(durationInput.value).toBe("180");
    expect(screen.getByText("3 min (180s)")).toBeInTheDocument();
    expect(btn3m).toHaveClass("bg-brand");
    expect(btn1m).not.toHaveClass("bg-brand");
    expect(screen.getByTestId("form-duration-ms").textContent).toBe("180000");

    // Click 5m preset
    const btn5m = screen.getByRole("button", { name: "5m" });
    fireEvent.click(btn5m);

    expect(durationInput.value).toBe("300");
    expect(screen.getByText("5 min (300s)")).toBeInTheDocument();
    expect(btn5m).toHaveClass("bg-brand");
    expect(btn3m).not.toHaveClass("bg-brand");
    expect(screen.getByTestId("form-duration-ms").textContent).toBe("300000");

    // Click 10m preset
    const btn10m = screen.getByRole("button", { name: "10m" });
    fireEvent.click(btn10m);

    expect(durationInput.value).toBe("600");
    expect(screen.getByText("10 min (600s)")).toBeInTheDocument();
    expect(btn10m).toHaveClass("bg-brand");
    expect(screen.getByTestId("form-duration-ms").textContent).toBe("600000");

    // Click 15m preset
    const btn15m = screen.getByRole("button", { name: "15m" });
    fireEvent.click(btn15m);

    expect(durationInput.value).toBe("900");
    expect(screen.getByText("15 min (900s)")).toBeInTheDocument();
    expect(btn15m).toHaveClass("bg-brand");
    expect(screen.getByTestId("form-duration-ms").textContent).toBe("900000");
  });

  it("updates duration and form state when typing custom seconds", () => {
    render(<TestWrapper />);

    const durationInput = screen.getByLabelText("Time Limit") as HTMLInputElement;

    // Type 90 seconds
    fireEvent.change(durationInput, { target: { value: "90" } });

    expect(durationInput.value).toBe("90");
    expect(screen.getByText("1m 30s (90s)")).toBeInTheDocument();
    expect(screen.getByTestId("form-duration-ms").textContent).toBe("90000");

    // Non-matching preset: all preset buttons are unselected
    const btn1m = screen.getByRole("button", { name: "1m" });
    const btn3m = screen.getByRole("button", { name: "3m" });
    expect(btn1m).not.toHaveClass("bg-brand");
    expect(btn3m).not.toHaveClass("bg-brand");

    // Typing a preset equivalent (e.g. 180s) selects that preset
    fireEvent.change(durationInput, { target: { value: "180" } });
    expect(screen.getByRole("button", { name: "3m" })).toHaveClass("bg-brand");
  });

  it("updates acknowledgements checkbox reactively", () => {
    render(<TestWrapper />);

    const checkbox = screen.getByRole("checkbox", {
      name: "I confirm these settings are correct",
    });
    expect(checkbox).not.toBeChecked();
    expect(screen.getByTestId("form-acknowledgements").textContent).toBe(
      "false",
    );

    fireEvent.click(checkbox);

    expect(checkbox).toBeChecked();
    expect(screen.getByTestId("form-acknowledgements").textContent).toBe(
      "true",
    );
  });

  it("enables submit CTA for restored drafts with title even when isDirty is false", () => {
    // When a draft is restored, defaultValues contains title and values, but isDirty is false
    render(<TestWrapper defaultValues={{ title: "Restored Draft Title" }} />);

    const submitBtn = screen.getByRole("button", { name: "Create quiz draft" });
    expect(submitBtn).toBeEnabled();
    expect(submitBtn).toHaveAttribute("type", "submit");
  });

  it("associates the slug label with the slug input via htmlFor", () => {
    render(<TestWrapper />);

    const slugInput = screen.getByPlaceholderText("my-quiz-slug");
    expect(slugInput.id).toBe("slug-slug");

    const slugLabel = screen.getByText("URL Slug");
    expect(slugLabel).toHaveAttribute("for", "slug-slug");
  });
});

describe("CreateQuizForm — Validation, Submission & Error Preservation", () => {
  it("blocks submission when acknowledgements is unchecked and shows validation feedback", async () => {
    render(<TestWrapper />);

    const titleInput = screen.getByPlaceholderText("e.g. World History Masters");
    fireEvent.change(titleInput, { target: { value: "World History Masters" } });

    const submitBtn = screen.getByRole("button", { name: "Create quiz draft" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText("Cannot create draft")).toBeInTheDocument();
    });

    expect(
      screen.getAllByText(
        "Please confirm that you have reviewed the settings before creating the draft.",
      ).length,
    ).toBeGreaterThanOrEqual(1);
    expect(mockCreateQuiz).not.toHaveBeenCalled();
  });

  it("blocks submission and surfaces schema validation errors for invalid slug", async () => {
    render(<TestWrapper />);

    const titleInput = screen.getByPlaceholderText("e.g. World History Masters");
    fireEvent.change(titleInput, { target: { value: "World History Masters" } });

    const slugInput = screen.getByPlaceholderText("my-quiz-slug");
    fireEvent.change(slugInput, { target: { value: "Invalid Slug!" } });

    const checkbox = screen.getByRole("checkbox", {
      name: "I confirm these settings are correct",
    });
    fireEvent.click(checkbox);

    const submitBtn = screen.getByRole("button", { name: "Create quiz draft" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText("Cannot create draft")).toBeInTheDocument();
    });

    expect(
      screen.getAllByText(
        "Slug must be lowercase alphanumeric with optional hyphens (e.g. `world-history`).",
      ).length,
    ).toBeGreaterThanOrEqual(1);
    expect(mockCreateQuiz).not.toHaveBeenCalled();
  });

  it("blocks submission and surfaces title validation error when title is empty", async () => {
    render(<TestWrapper />);

    const checkbox = screen.getByRole("checkbox", {
      name: "I confirm these settings are correct",
    });
    fireEvent.click(checkbox);

    const formEl = screen
      .getByRole("button", { name: "Create quiz draft" })
      .closest("form")!;
    fireEvent.submit(formEl);

    await waitFor(() => {
      expect(screen.getByText("Cannot create draft")).toBeInTheDocument();
    });

    expect(
      screen.getAllByText("Title cannot be empty.").length,
    ).toBeGreaterThanOrEqual(1);
    expect(mockCreateQuiz).not.toHaveBeenCalled();
  });

  it("submits valid form values and calls onSuccess with created quiz id and slug", async () => {
    mockCreateQuiz.mockResolvedValueOnce({
      data: {
        quizId: "quiz-created-1",
        slug: "world-history-masters",
      },
    });
    const onSuccess = vi.fn();

    render(<TestWrapper onSuccess={onSuccess} />);

    fireEvent.change(screen.getByPlaceholderText("e.g. World History Masters"), {
      target: { value: "World History Masters" },
    });
    fireEvent.change(screen.getByPlaceholderText("my-quiz-slug"), {
      target: { value: "world-history-masters" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "I confirm these settings are correct",
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Create quiz draft" }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith(
        "quiz-created-1",
        "world-history-masters",
      );
    });

    expect(mockCreateQuiz).toHaveBeenCalledTimes(1);
    expect(mockCreateQuiz).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "World History Masters",
        slug: "world-history-masters",
        initialVersion: expect.objectContaining({
          difficulty: "medium",
          durationMs: 60000,
          passingScorePercent: 70,
          rewardXp: 100,
        }),
      }),
    );
  });

  it("shows toast on QUIZ_SLUG_CONFLICT without generic banner and preserves all user input", async () => {
    mockCreateQuiz.mockRejectedValueOnce(
      makeApiError(409, "QUIZ_SLUG_CONFLICT", "Slug already exists"),
    );

    render(<TestWrapper />);

    const titleInput = screen.getByPlaceholderText(
      "e.g. World History Masters",
    ) as HTMLInputElement;
    const slugInput = screen.getByPlaceholderText(
      "my-quiz-slug",
    ) as HTMLInputElement;
    const descriptionInput = screen.getByPlaceholderText(
      "Describe what this quiz covers and why players should challenge themselves…",
    ) as HTMLTextAreaElement;
    const checkbox = screen.getByRole("checkbox", {
      name: "I confirm these settings are correct",
    });

    fireEvent.change(titleInput, { target: { value: "Ancient Civilizations" } });
    fireEvent.change(slugInput, { target: { value: "ancient-civilizations" } });
    fireEvent.change(descriptionInput, {
      target: { value: "Deep dive into Mesopotamia, Egypt, and Rome." },
    });
    fireEvent.click(screen.getByRole("button", { name: "3m" }));
    fireEvent.click(checkbox);

    fireEvent.click(screen.getByRole("button", { name: "Create quiz draft" }));

    await waitFor(() => {
      expect(screen.getByText("Slug already taken")).toBeInTheDocument();
    });

    expect(
      screen.getByText("Please choose a different URL slug for your quiz."),
    ).toBeInTheDocument();
    // QUIZ_SLUG_CONFLICT intentionally suppresses the generic FormErrorBanner
    expect(
      screen.queryByText("Something went wrong. Please try again."),
    ).not.toBeInTheDocument();

    // Verify all user inputs are preserved after submission failure
    expect(titleInput.value).toBe("Ancient Civilizations");
    expect(slugInput.value).toBe("ancient-civilizations");
    expect(descriptionInput.value).toBe(
      "Deep dive into Mesopotamia, Egypt, and Rome.",
    );
    expect(
      (screen.getByLabelText("Time Limit") as HTMLInputElement).value,
    ).toBe("180");
    expect(checkbox).toBeChecked();
  });

  it("shows error banner and toast on 5xx API error and preserves all user input", async () => {
    mockCreateQuiz.mockRejectedValueOnce(
      makeApiError(500, "GLOBAL_INTERNAL_ERROR", "Internal server error"),
    );

    render(<TestWrapper />);

    const titleInput = screen.getByPlaceholderText(
      "e.g. World History Masters",
    ) as HTMLInputElement;
    const slugInput = screen.getByPlaceholderText(
      "my-quiz-slug",
    ) as HTMLInputElement;
    const descriptionInput = screen.getByPlaceholderText(
      "Describe what this quiz covers and why players should challenge themselves…",
    ) as HTMLTextAreaElement;
    const checkbox = screen.getByRole("checkbox", {
      name: "I confirm these settings are correct",
    });

    fireEvent.change(titleInput, { target: { value: "Quantum Mechanics 101" } });
    fireEvent.change(slugInput, { target: { value: "quantum-mechanics-101" } });
    fireEvent.change(descriptionInput, {
      target: { value: "Wave functions, superposition, and entanglement." },
    });
    fireEvent.click(screen.getByRole("button", { name: "5m" }));
    fireEvent.click(checkbox);

    fireEvent.click(screen.getByRole("button", { name: "Create quiz draft" }));

    await waitFor(() => {
      expect(
        screen.getByText("Something went wrong. Please try again."),
      ).toBeInTheDocument();
    });

    // Both banner and error toast report the failure
    expect(
      screen.getAllByText("Quiz creation failed").length,
    ).toBeGreaterThanOrEqual(1);

    // Verify all user inputs are preserved after 5xx failure
    expect(titleInput.value).toBe("Quantum Mechanics 101");
    expect(slugInput.value).toBe("quantum-mechanics-101");
    expect(descriptionInput.value).toBe(
      "Wave functions, superposition, and entanglement.",
    );
    expect(
      (screen.getByLabelText("Time Limit") as HTMLInputElement).value,
    ).toBe("300");
    expect(checkbox).toBeChecked();
  });
});
