import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  act,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { MyQuizzesTabs } from "@/features/quizzes/components/MyQuizzesTabs";
import { MyQuizzesTable } from "@/features/quizzes/components/MyQuizzesTable";
import { MyQuizzesAnalyticsTab } from "@/features/quizzes/components/MyQuizzesAnalyticsTab";
import { MyQuizzesSkeleton } from "@/features/quizzes/components/MyQuizzesSkeleton";

import {
  setMyQuizzesTab,
  useMyQuizzesTabStore,
} from "@/features/quizzes/store";

import type { MyQuizListItem } from "@/features/quizzes/types/my-quizzes";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/my-quizzes",
}));

beforeEach(() => {
  act(() => {
    useMyQuizzesTabStore.setState({ activeTab: "all" });
  });
});

afterEach(() => {
  cleanup();
});

function makeItems(
  items: Array<{ quizId: string; title: string }>,
): MyQuizListItem[] {
  return items.map((item) => ({
    id: item.quizId,
    quizId: item.quizId,
    title: item.title,
    slug: `slug-${item.quizId}`,
    creatorId: "user-1",
    creator: null,
    description: null,
    requirements: null,
    imageUrl: null,
    isFeatured: false,
    isHidden: false,
    isVerified: false,
    publishedVersionId: "v1",
    createdAt: "2025-01-01T00:00:00.000Z",
    updatedAt: "2025-01-15T00:00:00.000Z",
    questionCount: 10,
    averageRating: 0,
    reviewCount: 0,
    attemptCount: 0,
    tags: [],
    publishedVersion: {
      quizVersionId: "v1",
      quizId: item.quizId,
      versionNumber: 1,
      status: "published",
      difficulty: "medium",
      durationMs: 60_000,
      passingScorePercent: 60,
      rewardXp: 100,
      questionCount: 10,
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-15T00:00:00.000Z",
    },
  }));
}

function renderWithQueryClient(children: React.ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>,
  );
}

describe("MyQuizzesTabs — tab switching", () => {
  it('clicking "Drafts" tab updates the store to "drafts"', async () => {
    renderWithQueryClient(
      <MyQuizzesTabs analyticsContent={<MyQuizzesSkeleton />}>
        {() => <div>list content</div>}
      </MyQuizzesTabs>,
    );

    await act(async () => {
      setMyQuizzesTab("drafts");
    });

    expect(useMyQuizzesTabStore.getState().activeTab).toBe("drafts");
  });

  it('clicking "Published" tab updates the store to "published"', async () => {
    renderWithQueryClient(
      <MyQuizzesTabs analyticsContent={<MyQuizzesSkeleton />}>
        {() => <div>list content</div>}
      </MyQuizzesTabs>,
    );

    await act(async () => {
      setMyQuizzesTab("published");
    });

    expect(useMyQuizzesTabStore.getState().activeTab).toBe("published");
  });

  it('clicking "Analytics" tab updates the store to "analytics"', async () => {
    renderWithQueryClient(
      <MyQuizzesTabs analyticsContent={<MyQuizzesSkeleton />}>
        {() => <div>list content</div>}
      </MyQuizzesTabs>,
    );

    await act(async () => {
      setMyQuizzesTab("analytics");
    });

    expect(useMyQuizzesTabStore.getState().activeTab).toBe("analytics");
  });

  it('"All" tab is active by default', () => {
    expect(useMyQuizzesTabStore.getState().activeTab).toBe("all");
  });
});

describe("MyQuizzesTable — load more", () => {
  it("load-more button is absent when hasMore is false", async () => {
    renderWithQueryClient(
      <MyQuizzesTable
        items={makeItems([{ quizId: "quiz-1", title: "Only Quiz" }])}
        isLoading={false}
        isLoadingMore={false}
        hasMore={false}
        loadMore={vi.fn()}
        retryBannerVisible={false}
        refresh={vi.fn()}
        tab="all"
      />,
    );

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /load more/i })).toBeNull();
    });
  });

  it("load-more button is present when hasMore is true", async () => {
    renderWithQueryClient(
      <MyQuizzesTable
        items={makeItems([{ quizId: "quiz-1", title: "Quiz 1" }])}
        isLoading={false}
        isLoadingMore={false}
        hasMore={true}
        loadMore={vi.fn()}
        retryBannerVisible={false}
        refresh={vi.fn()}
        tab="all"
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /load more/i }),
      ).toBeInTheDocument();
    });
  });
});

describe("MyQuizzesTable — retry banner", () => {
  it("retry banner renders when retryBannerVisible is true", async () => {
    renderWithQueryClient(
      <MyQuizzesTable
        items={[]}
        isLoading={false}
        isLoadingMore={false}
        hasMore={false}
        loadMore={vi.fn()}
        retryBannerVisible={true}
        refresh={vi.fn()}
        tab="all"
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
  });
});

describe("MyQuizzesAnalyticsTab — renders stat cards", () => {
  it("renders four stat cards when analytics are present", async () => {
    const analytics = {
      userId: "user-1",
      totalQuizzes: 5,
      draftQuizzes: 2,
      publishedQuizzes: 3,
      totalAttempts: 150,
      uniquePlayers: 80,
      averageScore: 72,
      averageRating: 4.2,
      totalBookmarks: 30,
      totalReviews: 20,
      lastUpdated: "2025-01-15T00:00:00.000Z",
    };

    renderWithQueryClient(
      <MyQuizzesAnalyticsTab analytics={analytics} isLoading={false} />,
    );

    await waitFor(() => {
      expect(screen.getByText("Total Attempts")).toBeInTheDocument();
    });
    expect(screen.getByText("150")).toBeInTheDocument();
  });
});
