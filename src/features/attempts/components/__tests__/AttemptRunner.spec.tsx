import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AttemptRunner } from "@/features/attempts/components/AttemptRunner";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/features/auth/hooks/use-auth-session", () => ({
  useAuthSession: () => ({
    bootstrapState: "authenticated",
    currentUser: { id: "user-1" },
  }),
}));

const runnerOutcomes: Record<string, unknown> = {};
const useAttemptRunnerMock = vi.fn(() => ({
  status: "idle",
  activeAttempt: null,
  attemptId: null,
  isActiveLoading: false,
  hasHydrated: true,
  submittedAnswers: {},
  navigation: null,
  error: null,
  isSubmitting: () => false,
  currentIndex: 0,
  totalQuestions: 2,
  currentQuestion: null,
  draftSelection: null,
  updateDraft: vi.fn(),
  submitCurrent: vi.fn(async () => undefined),
  withdrawCurrent: vi.fn(async () => undefined),
  goTo: vi.fn(),
  previous: vi.fn(),
  next: vi.fn(),
  start: vi.fn(async () => undefined),
  abandon: vi.fn(async () => undefined),
  consumeNavigation: vi.fn(),
  ...runnerOutcomes,
}));
vi.mock("@/features/attempts/hooks/useAttemptRunner", () => ({
  useAttemptRunner: () => useAttemptRunnerMock(),
}));

vi.mock("@/providers/ToastProvider", () => ({
  useToast: () => ({ push: vi.fn(), dismiss: vi.fn() }),
}));

vi.mock("@/features/quizzes/hooks/useQuizByIdOrSlug", () => ({
  useQuizByIdOrSlug: () => ({
    quiz: null,
    notFound: false,
    isLoading: false,
    error: null,
    retry: vi.fn(async () => undefined),
    isRetrying: false,
  }),
}));
vi.mock("@/features/attempts/hooks/useActiveAttempt", () => ({
  useActiveAttempt: () => ({
    attempt: null,
    isLoading: false,
    error: null,
    retry: vi.fn(async () => undefined),
  }),
}));

const baseProps = {
  quizId: "quiz-1",
  quizVersionId: "version-1",
  idOrSlug: "my-quiz",
  questions: [] as readonly never[],
};

describe("AttemptRunner — terminal branches", () => {
  it("renders the abandoned terminal state", () => {
    Object.assign(runnerOutcomes, { status: "abandoned", activeAttempt: null });
    render(<AttemptRunner {...baseProps} />);
    expect(screen.getByTestId("attempt-runner-abandoned")).toBeInTheDocument();
  });

  it("renders the completed placeholder when status is completed", () => {
    Object.assign(runnerOutcomes, { status: "completed", activeAttempt: null });
    render(<AttemptRunner {...baseProps} />);
    expect(screen.getByTestId("attempt-runner-completed")).toBeInTheDocument();
  });
});

describe("AttemptRunner — invariant", () => {
  it("does not import completion / review / analytics services", () => {
    const source = AttemptRunner.toString();
    expect(source).not.toMatch(
      /completeAttempt|getAttemptReview|getAttemptAnalytics/,
    );
  });
});

describe("AttemptRunner — question navigator & single question view", () => {
  const dummyQuestions = [
    {
      questionId: "q-1",
      questionText: "Question 1 Title",
      orderIndex: 0,
      imageUrl: null,
      answerOptions: [
        { optionId: "opt-1a", text: "Option 1A", value: "1a" },
        { optionId: "opt-1b", text: "Option 1B", value: "1b" },
      ],
    },
    {
      questionId: "q-2",
      questionText: "Question 2 Title",
      orderIndex: 1,
      imageUrl: null,
      answerOptions: [
        { optionId: "opt-2a", text: "Option 2A", value: "2a" },
        { optionId: "opt-2b", text: "Option 2B", value: "2b" },
      ],
    },
  ];

  it("renders only the active question, not the full list of all questions", () => {
    Object.assign(runnerOutcomes, {
      status: "in_progress",
      activeAttempt: { attemptId: "att-1" },
      totalQuestions: 2,
      questions: dummyQuestions,
      drafts: {},
      submittedAnswers: {},
    });

    render(
      <AttemptRunner {...baseProps} questions={dummyQuestions as never} />,
    );

    // Active question 1 is displayed
    expect(screen.getByText("Question 1 Title")).toBeInTheDocument();
    // Question 2 is NOT in the document (single question view)
    expect(screen.queryByText("Question 2 Title")).not.toBeInTheDocument();

    // Question navigator pills are present
    expect(screen.getByLabelText("Question 1")).toBeInTheDocument();
    expect(screen.getByLabelText("Question 2")).toBeInTheDocument();
  });

  it("navigates to the next question when Next button is clicked", async () => {
    const { fireEvent } = await import("@testing-library/react");
    Object.assign(runnerOutcomes, {
      status: "in_progress",
      activeAttempt: { attemptId: "att-1" },
      totalQuestions: 2,
      questions: dummyQuestions,
      drafts: {},
      submittedAnswers: {},
    });

    render(
      <AttemptRunner {...baseProps} questions={dummyQuestions as never} />,
    );

    expect(screen.getByText("Question 1 Title")).toBeInTheDocument();

    const nextBtn = screen.getByTestId("attempt-runner-next");
    fireEvent.click(nextBtn);

    expect(screen.getByText("Question 2 Title")).toBeInTheDocument();
    expect(screen.queryByText("Question 1 Title")).not.toBeInTheDocument();
  });

  it("navigates to question 2 when pill 2 is clicked in the navigator", async () => {
    const { fireEvent } = await import("@testing-library/react");
    Object.assign(runnerOutcomes, {
      status: "in_progress",
      activeAttempt: { attemptId: "att-1" },
      totalQuestions: 2,
      questions: dummyQuestions,
      drafts: {},
      submittedAnswers: {},
    });

    render(
      <AttemptRunner {...baseProps} questions={dummyQuestions as never} />,
    );

    const pill2 = screen.getByLabelText("Question 2");
    fireEvent.click(pill2);

    expect(screen.getByText("Question 2 Title")).toBeInTheDocument();
    expect(screen.queryByText("Question 1 Title")).not.toBeInTheDocument();
  });

  it("enables the submit button when all questions are answered in drafts", () => {
    Object.assign(runnerOutcomes, {
      status: "in_progress",
      activeAttempt: { attemptId: "att-1" },
      totalQuestions: 2,
      questions: dummyQuestions,
      drafts: {
        "q-1": {
          kind: "multiple_choice",
          questionId: "q-1",
          selectedOptionIds: ["opt-1a"],
        },
        "q-2": {
          kind: "multiple_choice",
          questionId: "q-2",
          selectedOptionIds: ["opt-2a"],
        },
      },
      submittedAnswers: {},
    });

    render(
      <AttemptRunner {...baseProps} questions={dummyQuestions as never} />,
    );

    const submitBtn = screen.getByTestId("attempt-runner-submit-quiz");
    expect(submitBtn).not.toBeDisabled();
    expect(screen.queryByText(/remaining/)).not.toBeInTheDocument();
  });

  it("allows submitting with remaining questions via confirmation alert dialog", async () => {
    const { fireEvent } = await import("@testing-library/react");
    const completeQuizMock = vi.fn().mockResolvedValue(undefined);
    Object.assign(runnerOutcomes, {
      status: "in_progress",
      activeAttempt: { attemptId: "att-1" },
      totalQuestions: 2,
      questions: dummyQuestions,
      drafts: {
        "q-1": {
          kind: "multiple_choice",
          questionId: "q-1",
          selectedOptionIds: ["opt-1a"],
        },
      },
      submittedAnswers: {},
      completeQuiz: completeQuizMock,
    });

    render(
      <AttemptRunner {...baseProps} questions={dummyQuestions as never} />,
    );

    const submitBtn = screen.getByTestId("attempt-runner-submit-quiz");
    expect(submitBtn).not.toBeDisabled();
    expect(screen.getByText("1 question remaining")).toBeInTheDocument();

    // Clicking submit opens the incomplete dialog
    fireEvent.click(submitBtn);
    expect(
      screen.getByTestId("attempt-incomplete-submit-dialog"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/If you submit now, unanswered questions will be marked as/i),
    ).toBeInTheDocument();

    // Clicking "Submit anyway" calls completeQuiz
    const confirmBtn = screen.getByTestId("attempt-incomplete-submit-confirm");
    fireEvent.click(confirmBtn);
    expect(completeQuizMock).toHaveBeenCalledTimes(1);
  });
});

const FEATURE_DIR = resolve(process.cwd(), "src/features/attempts");
const HOOKS_DIR = `${FEATURE_DIR}/hooks`;
const COMPONENTS_DIR = `${FEATURE_DIR}/components`;

const FORBIDDEN_AUTHOR_IMPORTS = [
  "QuizQuestionAuthor",
  "QuizAnswerOptionAuthor",
  "QuizAuthor",

  "attemptControllerEditQuestion",
  "attemptControllerAddOption",

  "getAttemptReview",
  "getAttemptAnalytics",
  "getAttemptReviewById",

  "correctAnswer",
  "correctOptionId",
  "correctOptionIds",
  "optionIsCorrect",
];

function readSource(file: string): string {
  return readFileSync(file, "utf8");
}

describe("AttemptRunner — static no-spoiler boundary", () => {
  it("the runner orchestrator never imports forbidden author DTOs", () => {
    const src = readSource(`${HOOKS_DIR}/useAttemptRunner.ts`);
    for (const forbidden of FORBIDDEN_AUTHOR_IMPORTS) {
      expect(src).not.toMatch(new RegExp(`\\b${forbidden}\\b`));
    }
  });

  it("the runner UI never imports forbidden author DTOs", () => {
    const candidates = ["AttemptRunner.tsx", "AttemptRunnerPage.tsx"];
    for (const file of candidates) {
      const src = readSource(`${COMPONENTS_DIR}/${file}`);
      for (const forbidden of FORBIDDEN_AUTHOR_IMPORTS) {
        expect(src).not.toMatch(new RegExp(`\\b${forbidden}\\b`));
      }
    }
  });

  it("the answer picker never imports author-side field identifiers", () => {
    const src = readSource(`${COMPONENTS_DIR}/AttemptAnswerPicker.tsx`);
    expect(src).not.toMatch(/\bisCorrect\b/);
    expect(src).not.toMatch(/correctAnswer|correctOptionId|correctOptionIds/);
  });

  it("the question card never references correctness data in its rendered output contract", () => {
    const src = readSource(`${COMPONENTS_DIR}/AttemptQuestionCard.tsx`);
    expect(src).not.toMatch(/\bisCorrect\b/);
    expect(src).not.toMatch(/correctAnswer/);
  });

  it("the runner feature never imports attempts service analytics / review", () => {
    const useActive = readSource(`${HOOKS_DIR}/useActiveAttempt.ts`);
    const useHydration = readSource(`${HOOKS_DIR}/useAttemptHydration.ts`);
    expect(useActive).not.toMatch(/getAttemptReview|getAttemptAnalytics/);
    expect(useHydration).not.toMatch(/getAttemptReview|getAttemptAnalytics/);
  });
});

describe("AttemptRunner — invariant: no score / result UI in 4.14", () => {
  it("the runner source does not render any score surface", () => {
    const candidates = [
      `${COMPONENTS_DIR}/AttemptRunner.tsx`,
      `${COMPONENTS_DIR}/AttemptQuestionCard.tsx`,
      `${COMPONENTS_DIR}/AttemptAnswerPicker.tsx`,
      `${COMPONENTS_DIR}/AttemptHeader.tsx`,
    ];
    for (const f of candidates) {
      const src = readSource(f);

      expect(src).not.toMatch(/>\s*score\s*</i);
      expect(src).not.toMatch(/score\s*=\s*{/);
    }
  });
});
