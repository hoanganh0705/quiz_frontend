import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";

import { PracticeMissedDrillDialog } from "../PracticeMissedDrillDialog";

import type React from "react";

const mockGetMissed = vi.fn();
const mockCheckMissed = vi.fn();
const mockToast = {
  push: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
};

vi.mock("@/providers/ToastProvider", () => ({
  useToast: () => mockToast,
}));

vi.mock("@/features/attempts/services/attempts.service", () => ({
  getAttemptMissedQuestions: (...args: unknown[]) => mockGetMissed(...args),
  checkAttemptMissedQuestion: (...args: unknown[]) => mockCheckMissed(...args),
}));

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe("PracticeMissedDrillDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("runs a zero-XP missed-question drill from question to summary", async () => {
    mockGetMissed.mockResolvedValueOnce({
      attemptId: "att-1",
      quizId: "quiz-1",
      quizTitle: "Algorithms",
      totalQuestions: 5,
      totalMissedCount: 1,
      awardXp: 0,
      questions: [
        {
          questionId: "q-1",
          position: 3,
          questionText: "Worst-case time complexity of binary search?",
          imageUrl: null,
          previousSelectedOptionId: "opt-wrong",
          options: [
            { optionId: "opt-wrong", position: 1, value: "O(n)" },
            { optionId: "opt-right", position: 2, value: "O(log n)" },
          ],
        },
      ],
    });
    mockCheckMissed.mockResolvedValueOnce({
      attemptId: "att-1",
      questionId: "q-1",
      selectedOptionId: "opt-right",
      isCorrect: true,
      correctOptionId: "opt-right",
      questionExplanation: "Binary search halves the range each step.",
      optionExplanations: [
        { optionId: "opt-right", isCorrect: true, explanation: null },
      ],
    });

    renderWithQuery(
      <PracticeMissedDrillDialog
        attemptId="att-1"
        open
        onOpenChange={vi.fn()}
      />,
    );

    expect(
      screen.getByTestId("practice-missed-zero-xp-badge"),
    ).toHaveTextContent("Practice Mode · 0 XP");

    await waitFor(() => {
      expect(
        screen.getByTestId("practice-missed-question-text"),
      ).toHaveTextContent("Worst-case time complexity of binary search?");
    });

    expect(screen.getByText("Previous pick")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("practice-missed-option-opt-right"));
    fireEvent.click(screen.getByTestId("practice-missed-check-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("practice-missed-feedback")).toHaveTextContent(
        "Binary search halves the range each step.",
      );
    });

    fireEvent.click(screen.getByTestId("practice-missed-next-btn"));

    expect(screen.getByTestId("practice-missed-summary")).toHaveTextContent(
      "1 / 1 mastered",
    );
    expect(screen.getByTestId("practice-missed-summary")).toHaveTextContent(
      "0 XP awarded",
    );
  });

  it("invokes onVipRequired and closes when backend returns VIP_REQUIRED_PRACTICE_MISSED", async () => {
    const onOpenChange = vi.fn();
    const onVipRequired = vi.fn();

    mockGetMissed.mockRejectedValueOnce(
      ApiError.fromInput({
        status: 403,
        code: "VIP_REQUIRED_PRACTICE_MISSED",
        message: "VIP Pass required",
      }),
    );

    renderWithQuery(
      <PracticeMissedDrillDialog
        attemptId="att-2"
        open
        onOpenChange={onOpenChange}
        onVipRequired={onVipRequired}
      />,
    );

    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
      expect(onVipRequired).toHaveBeenCalledTimes(1);
    });
  });
});
