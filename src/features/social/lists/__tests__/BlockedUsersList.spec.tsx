import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { useBlockedUsers } from "@/features/social/hooks/useBlockedUsers";
import { useRelationship } from "@/features/social/hooks/useRelationship";
import { BlockedUsersList } from "@/features/social/lists/BlockedUsersList";

vi.mock("@/features/auth/hooks/use-auth-session", () => ({
  useAuthSession: vi.fn(),
}));

vi.mock("@/features/social/hooks/useBlockedUsers", () => ({
  useBlockedUsers: vi.fn(),
}));

vi.mock("@/features/social/hooks/useRelationship", () => ({
  useRelationship: vi.fn(),
}));

vi.mock("@/features/social/hooks/useUnblock", () => ({
  useUnblock: () => ({
    unblock: vi.fn(),
    isPending: false,
    error: null,
  }),
}));

const mockedUseAuthSession = vi.mocked(useAuthSession);
const mockedUseBlockedUsers = vi.mocked(useBlockedUsers);
const mockedUseRelationship = vi.mocked(useRelationship);

describe("BlockedUsersList", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renders blocked users list for the signed-in owner instead of Not available", () => {
    mockedUseAuthSession.mockReturnValue({
      isAuthenticated: true,
      isBootstrapping: false,
      isDegraded: false,
      bootstrapState: "authenticated",
      currentUserId: "viewer-1",
      user: { userId: "viewer-1" } as never,
      currentUser: { userId: "viewer-1" } as never,
    });
    mockedUseRelationship.mockReturnValue({
      relationship: "none",
      isLoading: false,
      error: null,
    } as never);
    mockedUseBlockedUsers.mockReturnValue({
      users: [],
      isLoading: false,
      isStale: false,
      hasMore: false,
      loadMore: vi.fn(),
      error: null,
      retry: vi.fn(),
    });

    render(<BlockedUsersList />);

    expect(
      screen.getByRole("heading", { name: "Blocked Users" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/not available/i)).toBeNull();
  });
});
