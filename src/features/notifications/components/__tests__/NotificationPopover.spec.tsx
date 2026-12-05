import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NotificationPopover } from "@/features/notifications/components/NotificationPopover";

import { notificationMocks, makeNotification } from "./test-helpers";

vi.mock("@/features/notifications/hooks/useNotifications", async () => {
  const installed = (await import("./test-helpers")).installNotificationMocks();
  return { useNotifications: installed.useNotifications };
});

vi.mock(
  "@/features/notifications/hooks/useUnreadNotificationCount",
  async () => {
    const installed = (
      await import("./test-helpers")
    ).installNotificationMocks();
    return { useUnreadNotificationCount: installed.useUnreadNotificationCount };
  },
);

vi.mock("@/features/notifications/hooks/useNotificationSocket", async () => {
  const installed = (await import("./test-helpers")).installNotificationMocks();
  return { useNotificationSocket: installed.useNotificationSocket };
});

vi.mock("@/features/notifications/hooks/useMarkNotificationRead", async () => {
  const installed = (await import("./test-helpers")).installNotificationMocks();
  return { useMarkNotificationRead: installed.useMarkNotificationRead };
});

vi.mock(
  "@/features/notifications/hooks/useMarkNotificationUnread",
  async () => {
    const installed = (
      await import("./test-helpers")
    ).installNotificationMocks();
    return { useMarkNotificationUnread: installed.useMarkNotificationUnread };
  },
);

vi.mock("@/features/notifications/hooks/useDeleteNotification", async () => {
  const installed = (await import("./test-helpers")).installNotificationMocks();
  return { useDeleteNotification: installed.useDeleteNotification };
});

vi.mock(
  "@/features/notifications/hooks/useNotificationPreferences",
  async () => {
    const installed = (
      await import("./test-helpers")
    ).installNotificationMocks();
    return { useNotificationPreferences: installed.useNotificationPreferences };
  },
);

const mockMarkAllNotificationsRead = vi.fn();
const mockDeleteAllNotifications = vi.fn();
vi.mock("@/features/notifications/services/notifications.service", () => ({
  markAllNotificationsRead: (...args: unknown[]) =>
    mockMarkAllNotificationsRead(...args),
  deleteAllNotifications: (...args: unknown[]) =>
    mockDeleteAllNotifications(...args),
}));

vi.mock("@/components/ui/DropdownMenu", () => ({
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-content">{children}</div>
  ),
  DropdownMenuGroup: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-group">{children}</div>
  ),
  DropdownMenuLabel: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-label">{children}</div>
  ),
  DropdownMenuSeparator: () => <hr />,
}));

vi.mock("@/components/ui/ScrollArea", () => ({
  ScrollArea: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="scroll-area">{children}</div>
  ),
}));

vi.mock("@/features/notifications/components/NotificationItem", () => ({
  NotificationItem: ({
    notification,
  }: {
    notification: { id: string; title: string };
  }) => (
    <div data-testid="notification-item" data-id={notification.id}>
      {notification.title}
    </div>
  ),
}));

vi.mock("@/features/notifications/components/shared", () => ({
  NotificationEmptyState: ({ variant }: { variant?: string }) => (
    <div data-testid="empty-state" data-variant={variant}>
      Empty
    </div>
  ),
  NotificationErrorState: ({
    onRetry,
  }: {
    error?: unknown;
    onRetry: () => void;
  }) => (
    <div data-testid="error-state">
      <button onClick={onRetry}>Retry</button>
    </div>
  ),
  NotificationListSkeleton: () => (
    <div data-testid="list-skeleton">Loading...</div>
  ),
}));


describe("NotificationPopover", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    notificationMocks.useNotifications.mockReturnValue({
      items: [],
      isLoading: false,
      isLoadingMore: false,
      hasMore: false,
      loadMore: vi.fn(),
      error: null,
      refresh: vi.fn().mockResolvedValue(undefined),
      isStale: false,
    });
    mockMarkAllNotificationsRead.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("loading state", () => {
    it("renders the list skeleton during loading", () => {
      notificationMocks.useNotifications.mockReturnValue({
        items: [],
        isLoading: true,
        isLoadingMore: false,
        hasMore: false,
        loadMore: vi.fn(),
        error: null,
        refresh: vi.fn().mockResolvedValue(undefined),
        isStale: false,
      });

      render(<NotificationPopover />);

      expect(screen.getByTestId("list-skeleton")).toBeInTheDocument();
    });
  });

  describe("error state", () => {
    it("renders the error state with retry action", () => {
      const refresh = vi.fn().mockResolvedValue(undefined);
      notificationMocks.useNotifications.mockReturnValue({
        items: [],
        isLoading: false,
        isLoadingMore: false,
        hasMore: false,
        loadMore: vi.fn(),
        error: new Error("boom"),
        refresh,
        isStale: false,
      });

      render(<NotificationPopover />);

      expect(screen.getByTestId("error-state")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Retry"));
      expect(refresh).toHaveBeenCalled();
    });
  });

  describe("empty state", () => {
    it("renders the empty state (variant unread) when there are no notifications", () => {
      notificationMocks.useNotifications.mockReturnValue({
        items: [],
        isLoading: false,
        isLoadingMore: false,
        hasMore: false,
        loadMore: vi.fn(),
        error: null,
        refresh: vi.fn().mockResolvedValue(undefined),
        isStale: false,
      });

      render(<NotificationPopover />);

      const empty = screen.getByTestId("empty-state");
      expect(empty).toBeInTheDocument();
      expect(empty.getAttribute("data-variant")).toBe("unread");
    });
  });

  describe("rows and mark-all-read", () => {
    it("renders notification items", () => {
      notificationMocks.useNotifications.mockReturnValue({
        items: [
          makeNotification({ id: "n1", notificationId: "n1", title: "Hello" }),
          makeNotification({ id: "n2", notificationId: "n2", title: "World" }),
        ],
        isLoading: false,
        isLoadingMore: false,
        hasMore: false,
        loadMore: vi.fn(),
        error: null,
        refresh: vi.fn().mockResolvedValue(undefined),
        isStale: false,
      });

      render(<NotificationPopover />);

      expect(screen.getAllByTestId("notification-item")).toHaveLength(2);
    });

    it("shows the mark-all-read action when at least one notification is unread", () => {
      notificationMocks.useNotifications.mockReturnValue({
        items: [makeNotification({ isRead: false })],
        isLoading: false,
        isLoadingMore: false,
        hasMore: false,
        loadMore: vi.fn(),
        error: null,
        refresh: vi.fn().mockResolvedValue(undefined),
        isStale: false,
      });

      render(<NotificationPopover />);

      expect(
        screen.getByRole("button", { name: /mark all as read/i }),
      ).toBeInTheDocument();
    });

    it("does not show mark-all-read when all notifications are already read", () => {
      notificationMocks.useNotifications.mockReturnValue({
        items: [makeNotification({ isRead: true })],
        isLoading: false,
        isLoadingMore: false,
        hasMore: false,
        loadMore: vi.fn(),
        error: null,
        refresh: vi.fn().mockResolvedValue(undefined),
        isStale: false,
      });

      render(<NotificationPopover />);

      expect(
        screen.queryByRole("button", { name: /mark all as read/i }),
      ).not.toBeInTheDocument();
    });

    it("shows the delete all action when notifications exist and triggers deletion", async () => {
      mockDeleteAllNotifications.mockResolvedValue(undefined);
      notificationMocks.useNotifications.mockReturnValue({
        items: [makeNotification({ id: "n1", isRead: true })],
        isLoading: false,
        isLoadingMore: false,
        hasMore: false,
        loadMore: vi.fn(),
        error: null,
        refresh: vi.fn().mockResolvedValue(undefined),
        isStale: false,
      });

      render(<NotificationPopover />);

      const deleteBtn = screen.getByRole("button", {
        name: /delete all notifications/i,
      });
      expect(deleteBtn).toBeInTheDocument();

      fireEvent.click(deleteBtn);
      expect(mockDeleteAllNotifications).toHaveBeenCalledTimes(1);
    });
  });

  describe("view-all link", () => {
    it("renders the view-all link pointing to /notifications", () => {
      render(<NotificationPopover />);

      const link = screen.getByRole("link", { name: /view all/i });
      expect(link).toBeInTheDocument();
      expect(link.getAttribute("href")).toBe("/notifications");
    });
  });

  describe("refresh on open", () => {
    it("refreshes notifications each time the popover opens", () => {
      const refresh = vi.fn().mockResolvedValue(undefined);
      notificationMocks.useNotifications.mockReturnValue({
        items: [],
        isLoading: false,
        isLoadingMore: false,
        hasMore: false,
        loadMore: vi.fn(),
        error: null,
        refresh,
        isStale: false,
      });

      const { rerender } = render(<NotificationPopover isOpen={false} />);
      expect(refresh).not.toHaveBeenCalled();

      rerender(<NotificationPopover isOpen={true} />);
      expect(refresh).toHaveBeenCalledTimes(1);

      rerender(<NotificationPopover isOpen={false} />);
      rerender(<NotificationPopover isOpen={true} />);
      expect(refresh).toHaveBeenCalledTimes(2);
    });
  });
});
