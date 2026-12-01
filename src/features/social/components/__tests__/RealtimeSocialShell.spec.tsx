"use client";

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { RealtimeSocialShell } from "@/features/social/components/RealtimeSocialShell";
import { useEventDeduplicator } from "@/features/social/realtime/event-deduplicator";
import { useEventSequenceGuard } from "@/features/social/realtime/event-sequence-guard";

vi.mock("@/features/auth/hooks/use-auth-session", () => ({
  useAuthSession: vi.fn(),
}));

vi.mock("@/lib/realtime", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/realtime")>("@/lib/realtime");
  return {
    ...actual,
    useSocket: () => ({
      connectionState: "connected" as const,
      context: { state: "connected" as const, retryCount: 0, error: null },
      socket: null,
      error: null,
      reconnect: vi.fn(),
      disconnect: vi.fn(),
    }),
  };
});

vi.mock("@/lib/realtime/useSocket", () => ({
  useSocket: () => ({
    connectionState: "connected" as const,
    context: { state: "connected" as const, retryCount: 0, error: null },
    socket: null,
    error: null,
    reconnect: vi.fn(),
    disconnect: vi.fn(),
  }),
}));

const mockedUseAuthSession = vi.mocked(useAuthSession);

function RealtimeContextProbe() {
  const dedup = useEventDeduplicator();
  const guard = useEventSequenceGuard();
  return (
    <div data-testid="context-probe">
      {String(
        typeof dedup.has === "function" && typeof guard.accept === "function",
      )}
    </div>
  );
}

describe("RealtimeSocialShell", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("provides deduplicator and sequence guard contexts even while currentUser is null", () => {
    mockedUseAuthSession.mockReturnValue({
      isAuthenticated: true,
      isBootstrapping: true,
      isDegraded: false,
      bootstrapState: "bootstrapping",
      currentUserId: null,
      user: null,
      currentUser: null,
    });

    render(
      <RealtimeSocialShell>
        <RealtimeContextProbe />
      </RealtimeSocialShell>,
    );

    expect(screen.getByTestId("context-probe")).toHaveTextContent("true");
  });

  it("does not render a duplicate ConnectionStatusBadge in RealtimeSocialShell", () => {
    mockedUseAuthSession.mockReturnValue({
      isAuthenticated: true,
      isBootstrapping: false,
      isDegraded: false,
      bootstrapState: "authenticated",
      currentUserId: "user-1",
      user: { userId: "user-1" } as never,
      currentUser: { userId: "user-1" } as never,
    });

    render(
      <RealtimeSocialShell>
        <div data-testid="shell-child">ok</div>
      </RealtimeSocialShell>,
    );

    expect(screen.getByTestId("shell-child")).toBeInTheDocument();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
