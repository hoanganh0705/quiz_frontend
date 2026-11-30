import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAchievementNotificationRevalidation } from "@/features/achievements/hooks/useAchievementNotificationRevalidation";

const mockUseAuthSession = vi.fn();
vi.mock("@/features/auth/hooks/use-auth-session", () => ({
  useAuthSession: () => mockUseAuthSession(),
}));

const mockUseSocket = vi.fn();
vi.mock("@/lib/realtime/useSocket", () => ({
  useSocket: (...args: unknown[]) => mockUseSocket(...args),
}));

const mockUseRealtimeEvent = vi.fn();
vi.mock("@/lib/realtime/useRealtimeEvent", () => ({
  useRealtimeEvent: (...args: unknown[]) => mockUseRealtimeEvent(...args),
}));

describe("useAchievementNotificationRevalidation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuthSession.mockReturnValue({
      isAuthenticated: true,
      bootstrapState: "authenticated",
    });
    mockUseSocket.mockReturnValue({
      socket: null,
      connectionState: "disconnected",
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("does not connect or subscribe when unauthenticated", () => {
    mockUseAuthSession.mockReturnValue({
      isAuthenticated: false,
      bootstrapState: "unauthenticated",
    });
    mockUseSocket.mockReturnValue({
      socket: { connected: true },
      connectionState: "connected",
    });

    renderHook(() => useAchievementNotificationRevalidation());

    expect(mockUseSocket).toHaveBeenCalledWith(expect.any(String), {
      autoConnect: false,
      enabled: false,
    });
    const lastCall = mockUseRealtimeEvent.mock.calls.at(-1);
    expect(lastCall?.[1]).toBeNull();
    expect(lastCall?.[3]).toMatchObject({ enabled: false });
  });

  it("subscribes to notification:sent when authenticated AND socket is connected", () => {
    mockUseSocket.mockReturnValue({
      socket: { connected: true },
      connectionState: "connected",
    });

    renderHook(() => useAchievementNotificationRevalidation());

    const lastCall = mockUseRealtimeEvent.mock.calls.at(-1);
    expect(lastCall?.[1]).toBe("notification:sent");
    expect(lastCall?.[3]).toMatchObject({ enabled: true });
  });

  it("does NOT subscribe to notification:sent when socket is disconnected", () => {
    mockUseSocket.mockReturnValue({
      socket: { connected: false },
      connectionState: "disconnected",
    });

    renderHook(() => useAchievementNotificationRevalidation());

    const lastCall = mockUseRealtimeEvent.mock.calls.at(-1);
    expect(lastCall?.[1]).toBeNull();
    expect(lastCall?.[3]).toMatchObject({ enabled: false });
  });
});
