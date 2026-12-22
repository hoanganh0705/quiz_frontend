import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { ApiError } from "@/lib/api";

import { CommentsWidget } from "@/features/comments/components/CommentsWidget";
import { type CurrentUserResponseDto } from "@/features/auth/types";
import {
  type CommentItem,
  type CommentThreadItem,
  type CommentUserVote,
} from "@/features/comments/types";

const useAuthSessionMock = vi.fn();
const useQuizCommentsMock = vi.fn();
const useCreateCommentMock = vi.fn();
const useEditCommentMock = vi.fn();
const useDeleteCommentMock = vi.fn();
const useVoteCommentMock = vi.fn();
const useReportCommentMock = vi.fn();

vi.mock("@/features/auth/hooks/use-auth-session", () => ({
  useAuthSession: () => useAuthSessionMock(),
}));

vi.mock("@/features/comments/hooks/useQuizComments", () => ({
  useQuizComments: (args: unknown) => useQuizCommentsMock(args),
}));

vi.mock("@/features/comments/hooks/useCreateComment", () => ({
  useCreateComment: () => useCreateCommentMock(),
}));

vi.mock("@/features/comments/hooks/useEditComment", () => ({
  useEditComment: () => useEditCommentMock(),
}));

vi.mock("@/features/comments/hooks/useDeleteComment", () => ({
  useDeleteComment: () => useDeleteCommentMock(),
}));

vi.mock("@/features/comments/hooks/useVoteComment", () => ({
  useVoteComment: () => useVoteCommentMock(),
}));

vi.mock("@/features/comments/hooks/useReportComment", () => ({
  useReportComment: () => useReportCommentMock(),
}));

const useCommentRealtimeMock = vi.fn();

vi.mock("@/features/comments/hooks/useCommentRealtime", () => ({
  useCommentRealtime: (...args: unknown[]) => useCommentRealtimeMock(...args),
}));

const QUIZ_ID = "0192f4d8-3333-7000-8000-000000000001";

const SELF_USER: CurrentUserResponseDto = {
  userId: "0192f4d8-cccc-7000-8000-00000000000d",
  username: "self",
  email: "self@example.test",
  role: "user",
  isVerified: true,
};

const OTHER_USER_ID = "0192f4d8-eeee-7000-8000-000000000099";

function makeComment(
  id: string,
  overrides: {
    authorId?: string;
    body?: string;
    vote?: CommentUserVote;
    votesCount?: number;
    upvotesCount?: number;
    downvotesCount?: number;
    repliesCount?: number;
    parentCommentId?: string | null;
    deletedAt?: string | null;
    isHidden?: boolean;
    createdAt?: string;
  } = {},
): CommentItem {
  const displayName = "Other User" as unknown as {
    [key: string]: unknown;
  };
  const avatarUrl: { [key: string]: unknown } | null = null;
  return {
    id,
    quizId: QUIZ_ID,
    authorId: overrides.authorId ?? OTHER_USER_ID,
    author: {
      userId: overrides.authorId ?? OTHER_USER_ID,
      username: "other-user",
      displayName,
      avatarUrl,
    },
    parentCommentId: overrides.parentCommentId ?? null,
    body: overrides.body ?? `body of ${id}`,
    isHidden: overrides.isHidden ?? false,
    hiddenById: null,
    hiddenAt: null,
    votesCount: overrides.votesCount ?? 0,
    upvotesCount: overrides.upvotesCount ?? 0,
    downvotesCount: overrides.downvotesCount ?? 0,
    repliesCount: overrides.repliesCount ?? 0,
    createdAt: overrides.createdAt ?? "2026-08-01T00:00:00.000Z",
    updatedAt: overrides.createdAt ?? "2026-08-01T00:00:00.000Z",
    deletedAt: overrides.deletedAt ?? null,
  };
}

function makeThread(
  id: string,
  replies: CommentItem[] = [],
  repliesCountOverride?: number,
): CommentThreadItem {
  const parent = makeComment(id);
  return {
    ...parent,
    replies: replies.map((reply) => ({
      ...reply,
      parentCommentId: id,
    })),
    repliesCount: repliesCountOverride ?? replies.length,
    userVote: null,
  };
}

function makeApiError(
  status: number,
  code: string,
  message = `Mock ${status}`,
): ApiError {
  return new ApiError({
    isAxiosError: true,
    name: "AxiosError",
    message,
    code,
    config: undefined,
    request: undefined,
    response: {
      status,
      statusText: message,
      data: {
        type: "https://api.quiz.local/problems/x",
        title: message,
        status,
        detail: message,
        extensions: { code, requestId: "req-test" },
      },
      headers: {},
      config: undefined as never,
    },
    toJSON: () => ({}),
  } as unknown as Parameters<typeof ApiError.fromAxios>[0]);
}

const defaultWriteHooks = {
  create: {
    createComment: vi.fn(),
    isLoading: false,
    error: null as ApiError | null,
    errorCopy: null as ReturnType<typeof Object> | null,
    resetError: vi.fn(),
  },
  edit: {
    editComment: vi.fn(),
    isLoading: false,
    error: null as ApiError | null,
    errorCopy: null as ReturnType<typeof Object> | null,
    resetError: vi.fn(),
  },
  delete: {
    deleteComment: vi.fn(),
    isLoading: false,
    error: null as ApiError | null,
    errorCopy: null as ReturnType<typeof Object> | null,
    resetError: vi.fn(),
  },
  vote: {
    toggleVote: vi.fn(),
    isLoading: false,
  },
  report: {
    report: vi.fn(),
    isLoading: false,
    reported: false,
    isAlreadyReported: false,
    error: null as ApiError | null,
    resetError: vi.fn(),
  },
};

function setUnauthenticated() {
  useAuthSessionMock.mockReturnValue({
    currentUser: null,
    currentUserId: null,
    isAuthenticated: false,
    isBootstrapping: false,
    authSessionId: "anon",
    clearSession: vi.fn(),
  });
}

function setAuthLoading() {
  useAuthSessionMock.mockReturnValue({
    currentUser: null,
    currentUserId: null,
    isAuthenticated: false,
    isBootstrapping: true,
    authSessionId: "anon",
    clearSession: vi.fn(),
  });
}

function setAuthenticated(user: CurrentUserResponseDto = SELF_USER) {
  useAuthSessionMock.mockReturnValue({
    currentUser: user,
    currentUserId: user.userId,
    isAuthenticated: true,
    isBootstrapping: false,
    authSessionId: user.userId,
    clearSession: vi.fn(),
  });
}

function setReadHook(args: {
  items?: CommentThreadItem[];
  isLoading?: boolean;
  isLoadingMore?: boolean;
  hasMore?: boolean;
  error?: ApiError | null;
  refresh?: () => Promise<void>;
  loadMore?: () => Promise<void>;
}) {
  useQuizCommentsMock.mockReturnValue({
    items: args.items ?? [],
    isLoading: args.isLoading ?? false,
    isLoadingMore: args.isLoadingMore ?? false,
    hasMore: args.hasMore ?? false,
    error: args.error ?? null,
    refresh:
      args.refresh ?? (vi.fn(async () => undefined) as () => Promise<void>),
    loadMore:
      args.loadMore ?? (vi.fn(async () => undefined) as () => Promise<void>),
  });
}

function setWriteHooks() {
  useCreateCommentMock.mockReturnValue(defaultWriteHooks.create);
  useEditCommentMock.mockReturnValue(defaultWriteHooks.edit);
  useDeleteCommentMock.mockReturnValue(defaultWriteHooks.delete);
  useVoteCommentMock.mockReturnValue(defaultWriteHooks.vote);
  useReportCommentMock.mockReturnValue(defaultWriteHooks.report);
  useCommentRealtimeMock.mockReturnValue({
    isConnected: false,
    connectionState: "disconnected",
  });
}

function renderWidget() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <CommentsWidget quizId={QUIZ_ID} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  setUnauthenticated();
  setReadHook({});
  setWriteHooks();
});

afterEach(() => {
  cleanup();
});

describe("CommentsWidget — page-level composition", () => {
  it("renders the comments section with the heading and quiz id", () => {
    renderWidget();

    const section = screen.getByTestId("comments-widget");
    expect(section).toBeInTheDocument();
    expect(section).toHaveAttribute("data-quiz-id", QUIZ_ID);
    expect(
      screen.getByRole("heading", { level: 2, name: "Comments" }),
    ).toBeInTheDocument();
  });

  it("shows the auth-loading skeleton while useAuth is loading", () => {
    setAuthLoading();
    renderWidget();

    expect(
      screen.getByTestId("comments-widget-auth-skeleton"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Comments" }),
    ).not.toBeInTheDocument();
  });

  it("shows the empty state when no comments are returned", () => {
    setUnauthenticated();
    setReadHook({ items: [] });
    renderWidget();

    expect(screen.getByTestId("comment-thread-list-empty")).toBeInTheDocument();
    expect(screen.getByText("Be the first to comment.")).toBeInTheDocument();
  });

  it("displays top-level comments with the author handle and a relative time", () => {
    setUnauthenticated();

    const RECENT = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    setReadHook({
      items: [
        makeThread(
          "c-top",
          [
            makeComment("c-reply", {
              authorId: OTHER_USER_ID,
              body: "first reply",
              createdAt: RECENT,
            }),
          ],
          1,
        ),
        // Override the parent thread's `createdAt` so the top-level
        // `<time>` also renders within the relative-time window.
      ].map((thread) => ({ ...thread, createdAt: RECENT, updatedAt: RECENT })),
    });
    renderWidget();

    const top = screen.getByTestId("comment-item-c-top");
    expect(top).toBeInTheDocument();
    expect(top).toHaveAttribute("data-depth", "0");
    expect(within(top).getByText("Other User")).toBeInTheDocument();

    expect(within(top).getByText(/ago|just now/)).toBeInTheDocument();

    // Replies start hidden by default; expanding reveals them one-way (no hide toggle).
    expect(screen.queryByTestId("comment-item-c-reply")).not.toBeInTheDocument();
    const toggle = screen.getByTestId("comment-thread-toggle-c-top");
    expect(toggle).toHaveTextContent("View 1 reply");
    fireEvent.click(toggle);

    const reply = screen.getByTestId("comment-item-c-reply");
    expect(reply).toHaveAttribute("data-depth", "1");
    expect(within(reply).getByText("first reply")).toBeInTheDocument();
    expect(
      screen.queryByTestId("comment-thread-toggle-c-top"),
    ).not.toBeInTheDocument();
  });
});

describe("CommentsWidget — auth gating", () => {
  it("authenticated viewer sees the top-level composer", () => {
    setAuthenticated();
    setReadHook({});
    renderWidget();

    expect(screen.getByTestId("comment-top-level-form")).toBeInTheDocument();
    expect(screen.getByTestId("comment-top-level-body")).toBeInTheDocument();
  });

  it("unauthenticated viewer does NOT see the top-level composer", () => {
    setUnauthenticated();
    setReadHook({
      items: [makeThread("c-top", [], 0)],
    });
    renderWidget();

    expect(
      screen.queryByTestId("comment-top-level-form"),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("comment-item-c-top")).toBeInTheDocument();
  });

  it("authenticated viewer can post a top-level comment", async () => {
    const createComment = vi.fn().mockResolvedValue({ commentId: "c-new" });
    const refresh = vi.fn(async () => undefined);
    useCreateCommentMock.mockReturnValue({
      createComment,
      isLoading: false,
      error: null,
      errorCopy: null,
      resetError: vi.fn(),
    });
    setAuthenticated();
    setReadHook({ items: [], refresh });

    renderWidget();

    const textarea = screen.getByTestId("comment-top-level-body");
    fireEvent.change(textarea, {
      target: { value: "A new top-level comment" },
    });
    fireEvent.click(screen.getByTestId("comment-top-level-submit"));

    await waitFor(() => {
      expect(createComment).toHaveBeenCalledWith({
        body: "A new top-level comment",
      });
    });

    await waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
  });
});

describe("CommentsWidget — reply form", () => {
  it("opens the inline reply form when the top-level reply link is clicked", () => {
    setAuthenticated();
    setReadHook({
      items: [makeThread("c-top", [], 0)],
    });
    renderWidget();

    expect(
      screen.queryByTestId("comment-reply-form-c-top"),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("comment-reply-open-c-top"));

    expect(screen.getByTestId("comment-reply-form-c-top")).toBeInTheDocument();
    expect(screen.getByTestId("comment-reply-body-c-top")).toBeInTheDocument();
  });

  it("attaches replies to depth-1 comments onto the root thread with @mention prefill", async () => {
    const createComment = vi.fn().mockResolvedValue({ commentId: "c-reply-2" });
    useCreateCommentMock.mockReturnValue({
      createComment,
      isLoading: false,
      error: null,
      errorCopy: null,
      resetError: vi.fn(),
    });
    setAuthenticated();
    setReadHook({
      items: [
        makeThread("c-top", [
          makeComment("c-reply", {
            authorId: OTHER_USER_ID,
            body: "a reply",
          }),
        ]),
      ],
    });
    renderWidget();

    fireEvent.click(screen.getByTestId("comment-thread-toggle-c-top"));
    const replyTrigger = screen.getByTestId("comment-reply-open-c-reply");
    expect(replyTrigger).toHaveTextContent("Reply");

    fireEvent.click(replyTrigger);
    expect(screen.getByTestId("comment-reply-form-c-reply")).toBeInTheDocument();

    const textarea = screen.getByTestId(
      "comment-reply-body-c-reply",
    ) as HTMLTextAreaElement;
    expect(textarea.value).toBe("@other-user ");
    expect(document.activeElement).toBe(textarea);

    fireEvent.change(textarea, {
      target: { value: "@other-user totally agree!" },
    });
    fireEvent.click(screen.getByTestId("comment-reply-submit-c-reply"));

    await waitFor(() => {
      expect(createComment).toHaveBeenCalledWith({
        body: "@other-user totally agree!",
        parentId: "c-top",
      });
    });
  });

  it("disables the reply submit when the thread is at the reply cap", () => {
    setAuthenticated();
    setReadHook({
      items: [makeThread("c-top", [], 100)],
    });
    renderWidget();

    fireEvent.click(screen.getByTestId("comment-reply-open-c-top"));

    expect(screen.getByTestId("comment-reply-cap-c-top")).toBeInTheDocument();

    expect(screen.getByTestId("comment-reply-submit-c-top")).toBeDisabled();
    expect(screen.getByTestId("comment-reply-submit-c-top")).toHaveTextContent(
      "Thread limit reached",
    );
  });

  it("renders independent reply forms per thread", () => {
    setAuthenticated();
    setReadHook({
      items: [makeThread("c-top-1", [], 0), makeThread("c-top-2", [], 0)],
    });
    renderWidget();

    fireEvent.click(screen.getByTestId("comment-reply-open-c-top-1"));

    expect(
      screen.getByTestId("comment-reply-form-c-top-1"),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("comment-reply-form-c-top-2"),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("comment-reply-cancel-c-top-1"));
    expect(
      screen.queryByTestId("comment-reply-form-c-top-1"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByTestId("comment-reply-open-c-top-2"),
    ).toBeInTheDocument();
  });
});

describe("CommentsWidget — vote buttons", () => {
  it("shows the up/down vote buttons for a non-owner comment", () => {
    setAuthenticated();
    setReadHook({
      items: [makeThread("c-other", [], 0)],
    });
    renderWidget();

    const vote = screen.getByTestId("comment-vote-c-other");
    expect(
      within(vote).getByTestId("comment-vote-c-other-up"),
    ).toBeInTheDocument();
    expect(
      within(vote).getByTestId("comment-vote-c-other-down"),
    ).toBeInTheDocument();
  });

  it("hides the vote buttons and only renders the count when the viewer is the author", () => {
    setAuthenticated();

    useQuizCommentsMock.mockReturnValue({
      items: [
        {
          ...makeThread("c-self", [], 0),
          authorId: SELF_USER.userId,
          author: {
            userId: SELF_USER.userId,
            username: "self",
            displayName: "Other User" as unknown as { [key: string]: unknown },
            avatarUrl: null,
          },
        },
      ],
      isLoading: false,
      isLoadingMore: false,
      hasMore: false,
      error: null,
      refresh: vi.fn(async () => undefined),
      loadMore: vi.fn(async () => undefined),
    });
    renderWidget();

    const vote = screen.getByTestId("comment-vote-c-self");
    expect(vote).toHaveAttribute("aria-label", "Your comment");
    expect(
      within(vote).queryByTestId("comment-vote-c-self-up"),
    ).not.toBeInTheDocument();
    expect(
      within(vote).queryByTestId("comment-vote-c-self-down"),
    ).not.toBeInTheDocument();

    expect(
      screen.getByTestId("comment-item-self-tag-c-self"),
    ).toBeInTheDocument();
  });

  it("routes a vote click through useVoteComment", () => {
    const toggleVote = vi.fn().mockResolvedValue(undefined);
    useVoteCommentMock.mockReturnValue({ toggleVote, isLoading: false });
    setAuthenticated();
    setReadHook({
      items: [makeThread("c-vote", [], 0)],
    });
    renderWidget();

    fireEvent.click(screen.getByTestId("comment-vote-c-vote-up"));

    expect(toggleVote).toHaveBeenCalledWith("upvote", null);
  });
});

describe("CommentsWidget — edit + delete controls", () => {
  it("renders edit + delete affordances only for the author", () => {
    setAuthenticated();
    useQuizCommentsMock.mockReturnValue({
      items: [
        {
          ...makeThread("c-self", [], 0),
          authorId: SELF_USER.userId,
          author: {
            userId: SELF_USER.userId,
            username: "self",
            displayName: "Self User" as unknown as { [key: string]: unknown },
            avatarUrl: null,
          },
        },
        makeThread("c-other", [], 0),
      ],
      isLoading: false,
      isLoadingMore: false,
      hasMore: false,
      error: null,
      refresh: vi.fn(async () => undefined),
      loadMore: vi.fn(async () => undefined),
    });
    renderWidget();

    expect(
      screen.getByTestId("comment-edit-actions-c-self"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("comment-edit-open-c-self")).toBeInTheDocument();
    expect(
      screen.getByTestId("comment-delete-open-c-self"),
    ).toBeInTheDocument();

    expect(
      screen.queryByTestId("comment-edit-actions-c-other"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("comment-delete-open-c-other"),
    ).not.toBeInTheDocument();
  });
});

describe("CommentsWidget — report dialog", () => {
  it("opens the report dialog and submits with the chosen reason", async () => {
    const report = vi.fn().mockResolvedValue(undefined);
    useReportCommentMock.mockReturnValue({
      report,
      isLoading: false,
      reported: false,
      isAlreadyReported: false,
      error: null,
      resetError: vi.fn(),
    });
    setAuthenticated();
    setReadHook({
      items: [makeThread("c-abuse", [], 0)],
    });
    renderWidget();

    const reportButton = screen.getByTestId("comment-item-report-c-abuse");
    fireEvent.click(reportButton);

    const dialog = screen.getByTestId("comment-report-dialog-c-abuse");
    expect(dialog).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("comment-report-reason-c-abuse"), {
      target: { value: "spam" },
    });
    fireEvent.click(screen.getByTestId("comment-report-submit-c-abuse"));

    await waitFor(() => {
      expect(report).toHaveBeenCalledWith({
        reason: "spam",
        description: undefined,
      });
    });
  });
});

describe("CommentsWidget — error states", () => {
  it("renders the list-level error banner with user-friendly copy", () => {
    setUnauthenticated();
    setReadHook({
      error: makeApiError(404, "COMMENT_QUIZ_NOT_FOUND"),
    });
    renderWidget();

    const banner = screen.getByTestId("comment-thread-list-error");
    expect(banner).toHaveAttribute("role", "alert");

    expect(
      within(banner).getByText("Comment Quiz Not Found"),
    ).toBeInTheDocument();
    expect(
      within(banner).getByText("Comment was not found."),
    ).toBeInTheDocument();
  });

  it("renders the top-level composer error when the post fails", () => {
    setAuthenticated();
    useCreateCommentMock.mockReturnValue({
      createComment: vi.fn(),
      isLoading: false,
      error: makeApiError(409, "COMMENT_REPLY_LIMIT_EXCEEDED"),
      errorCopy: null,
      resetError: vi.fn(),
    });
    setReadHook({ items: [] });

    renderWidget();

    const error = screen.getByTestId("comment-top-level-error");
    expect(error).toHaveAttribute("role", "alert");
    expect(error).toHaveTextContent(/Reply limit reached/i);
  });
});

describe("CommentsWidget — polish (T-4.12.22)", () => {
  it('shows "Be the first to reply" CTA on an empty thread', () => {
    setAuthenticated();
    setReadHook({
      items: [makeThread("c-empty", [], 0)],
    });
    renderWidget();

    const cta = screen.getByTestId("comment-reply-open-c-empty");
    expect(cta).toHaveTextContent("Be the first to reply");
    expect(cta).toHaveAttribute("aria-label", "Be the first to reply");
  });

  it('shows "Reply" CTA on a thread with at least one reply', () => {
    setAuthenticated();
    setReadHook({
      items: [
        makeThread("c-populated", [makeComment("r-1", { body: "a" })], 1),
      ],
    });
    renderWidget();

    const cta = screen.getByTestId("comment-reply-open-c-populated");
    expect(cta).toHaveTextContent("Reply");
    expect(cta).toHaveAttribute("aria-label", "Reply");
  });

  it("returns focus to the reply trigger button after cancel", () => {
    setAuthenticated();
    setReadHook({
      items: [makeThread("c-focus", [], 0)],
    });
    renderWidget();

    fireEvent.click(screen.getByTestId("comment-reply-open-c-focus"));
    expect(
      screen.getByTestId("comment-reply-form-c-focus"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("comment-reply-cancel-c-focus"));

    expect(
      screen.queryByTestId("comment-reply-form-c-focus"),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("comment-reply-open-c-focus")).toHaveFocus();
  });

  it('replaces the report button with a "Reported" badge after a successful report', () => {
    useReportCommentMock.mockReturnValue({
      report: vi.fn().mockResolvedValue(true),
      isLoading: false,
      reported: true,
      isAlreadyReported: false,
      error: null,
      resetError: vi.fn(),
    });
    setAuthenticated();
    setReadHook({
      items: [makeThread("c-report-target", [], 0)],
    });
    renderWidget();

    fireEvent.click(screen.getByTestId("comment-item-report-c-report-target"));

    expect(
      screen.getByTestId("comment-item-reported-c-report-target"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("comment-item-reported-c-report-target"),
    ).toHaveAttribute("aria-label", "You reported this comment");
  });

  it("renders a screen-reader live region for vote actions", () => {
    const toggleVote = vi.fn().mockResolvedValue(undefined);
    useVoteCommentMock.mockReturnValue({ toggleVote, isLoading: false });
    setAuthenticated();
    setReadHook({
      items: [makeThread("c-vote-announce", [], 0)],
    });
    renderWidget();

    fireEvent.click(screen.getByTestId("comment-vote-c-vote-announce-up"));

    const voteContainer = screen.getByTestId("comment-vote-c-vote-announce");
    const liveRegion = within(voteContainer).getByRole("status");
    expect(liveRegion).toHaveAttribute("aria-live", "polite");
    expect(liveRegion).toHaveTextContent(/Vote recorded/);
  });
});
