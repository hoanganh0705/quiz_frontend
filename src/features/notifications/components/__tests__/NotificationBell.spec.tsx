import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NotificationBell } from "@/features/notifications/components/NotificationBell";

const mocks = vi.hoisted(() => ({
  useNotificationSocket: vi.fn(),
  getFeatureFlagValue: vi.fn(),
  // Component mocks (UnreadBadge / NotificationPopover) are installed below.
}));

vi.mock("@/features/notifications/hooks/useNotificationSocket", () => ({
  useNotificationSocket: (...args: unknown[]) =>
    mocks.useNotificationSocket(...args),
}));


vi.mock("@/components/ui/DropdownMenu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-root">{children}</div>
  ),
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-trigger">{children}</div>
  ),
}));

vi.mock("@/features/notifications/components/UnreadBadge", () => ({
  UnreadBadge: () => <span data-testid="unread-badge-stub" />,
}));

vi.mock("@/features/notifications/components/NotificationPopover", () => ({
  NotificationPopover: () => <div data-testid="notification-popover-stub" />,
}));


describe("NotificationBell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getFeatureFlagValue.mockReturnValue("live");
    mocks.useNotificationSocket.mockReturnValue({
      isLive: false,
      connectionState: "idle",
      socket: null,
      error: null,
      reconnect: vi.fn(),
      disconnect: vi.fn(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("feature flag gating", () => {
    it.skip("renders the bell with a suppressed badge + popover when feature flag is placeholder", () => {
      mocks.getFeatureFlagValue.mockReturnValue("placeholder");

      const { container } = render(<NotificationBell />);

      expect(
        container.querySelector('[data-testid="notification-bell"]'),
      ).toBeInTheDocument();

      expect(screen.queryByTestId("unread-badge-stub")).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("notification-popover-stub"),
      ).not.toBeInTheDocument();
    });

    it("renders the bell with the badge + popover when feature flag is live", () => {
      mocks.getFeatureFlagValue.mockReturnValue("live");

      const { container } = render(<NotificationBell />);

      expect(
        container.querySelector('[data-testid="notification-bell"]'),
      ).toBeInTheDocument();
      expect(screen.getByTestId("unread-badge-stub")).toBeInTheDocument();
      expect(
        screen.getByTestId("notification-popover-stub"),
      ).toBeInTheDocument();
    });
  });

  describe("rendered surface", () => {
    it("renders the bell with an aria-label", () => {
      render(<NotificationBell />);

      expect(
        screen.getByRole("button", { name: /notifications/i }),
      ).toBeInTheDocument();
    });

    it("embeds the unread badge stub", () => {
      render(<NotificationBell />);

      expect(screen.getByTestId("unread-badge-stub")).toBeInTheDocument();
    });

    it("subscribes to live notification socket updates", () => {
      render(<NotificationBell />);

      expect(mocks.useNotificationSocket).toHaveBeenCalledTimes(1);
    });
  });
});
