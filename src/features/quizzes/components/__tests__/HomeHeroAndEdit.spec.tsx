import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { HomeHeroSection } from "@/features/quizzes/components/HomeHeroSection";
import { QuestionListItem } from "@/features/quizzes/components/QuestionEditor/QuestionListItem";

import { TooltipProvider } from "@/components/ui/Tooltip";

describe("HomeHeroSection & QuestionListItem", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renders live featured quiz card when featuredQuiz is provided", () => {
    render(
      <HomeHeroSection
        featuredQuiz={{
          quizId: "q-1",
          creatorId: "u-1",
          creator: null,
          title: "Distributed Systems Trivia",
          description: "Consensus, replication, and partitions.",
          slug: "distributed-systems-trivia",
          categoryName: "Engineering",
          isFeatured: true,
          isHidden: false,
          isVerified: true,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
          questionCount: 12,
          averageRating: 4.8,
          reviewCount: 10,
          attemptCount: 25,
          publishedVersion: {
            quizVersionId: "v-1",
            quizId: "q-1",
            versionNumber: 1,
            status: "published",
            difficulty: "medium",
            durationMs: 600_000,
            passingScorePercent: 70,
            rewardXp: 150,
            questionCount: 12,
            createdAt: "2026-01-01T00:00:00Z",
            publishedAt: "2026-01-01T00:00:00Z",
            updatedAt: "2026-01-01T00:00:00Z",
          },
          tags: [],
        }}
      />,
    );

    expect(
      screen.getByText("Distributed Systems Trivia"),
    ).toBeInTheDocument();
    expect(screen.getByText("Engineering")).toBeInTheDocument();
    expect(screen.getByText("12 questions")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /play now/i })).toHaveAttribute(
      "href",
      "/quizzes/distributed-systems-trivia",
    );
  });

  it("enables edit and delete callbacks on draft QuestionListItem", () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const question = {
      questionId: "ques-1",
      quizVersionId: "ver-1",
      position: 1,
      questionText: "What is Raft?",
      imageUrl: null,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
      answerOptions: [
        {
          optionId: "opt-1",
          questionId: "ques-1",
          position: 1,
          value: "Consensus algorithm",
          isCorrect: true,
          createdAt: "2026-01-01T00:00:00Z",
        },
        {
          optionId: "opt-2",
          questionId: "ques-1",
          position: 2,
          value: "Sorting algorithm",
          isCorrect: false,
          createdAt: "2026-01-01T00:00:00Z",
        },
      ],
    };

    render(
      <TooltipProvider>
        <QuestionListItem
          question={question}
          isDraft={true}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </TooltipProvider>,
    );

    fireEvent.click(screen.getByTestId("question-edit-ques-1"));
    expect(onEdit).toHaveBeenCalledWith(question);

    fireEvent.click(screen.getByTestId("question-delete-ques-1"));
    expect(onDelete).toHaveBeenCalledWith(question);
  });
});
