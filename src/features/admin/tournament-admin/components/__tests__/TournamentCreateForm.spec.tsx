import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TournamentCreateForm } from "../TournamentCreateForm";

import type React from "react";

const mockCreate = vi.fn();
const mockUseCategoryAdminList = vi.fn();

vi.mock("@/features/admin/tournament-admin/hooks/useCreateTournament", () => ({
  useCreateTournament: () => ({
    create: mockCreate,
    error: null,
    isPending: false,
  }),
}));

vi.mock("@/features/admin/category-admin/hooks/useCategoryAdminList", () => ({
  useCategoryAdminList: () => mockUseCategoryAdminList(),
}));

vi.mock("@/features/admin/components/AuditActionShell", () => ({
  AuditActionShell: ({
    mutate,
    onBreadcrumb,
    children,
  }: {
    mutate: () => Promise<unknown>;
    onBreadcrumb?: (b: unknown) => void;
    children: (shell: {
      isPending: boolean;
      retry: () => Promise<void>;
    }) => React.ReactNode;
  }) => {
    const retry = async () => {
      try {
        const after = await mutate();
        onBreadcrumb?.({ status: "success", after });
      } catch {
        // validation/mutation error handled by caller
      }
    };
    return <>{children({ isPending: false, retry })}</>;
  },
}));

describe("<TournamentCreateForm />", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseCategoryAdminList.mockReturnValue({
      active: [
        {
          categoryId: "01937d10-0000-7000-8000-000000000001",
          name: "Science",
          description: null,
          slug: "science",
          imageUrl: null,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
          deletedAt: null,
        },
        {
          categoryId: "01937d10-0000-7000-8000-000000000002",
          name: "History",
          description: null,
          slug: "history",
          imageUrl: null,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
          deletedAt: null,
        },
      ],
      softDeleted: [],
      all: [],
      isLoading: false,
      isValidating: false,
      error: null,
      mutate: vi.fn(),
    });
  });

  it("renders manual DateTimeInput placeholders, trailing calendar buttons, and a Category dropdown", () => {
    render(<TournamentCreateForm onSuccess={vi.fn()} onCancel={vi.fn()} />);

    const startInput = screen.getByTestId("tournament-create-input-startAt");
    const endInput = screen.getByTestId("tournament-create-input-endAt");

    expect(startInput).toHaveAttribute("type", "text");
    expect(startInput).toHaveAttribute("placeholder", "YYYY-MM-DD HH:mm");
    expect(endInput).toHaveAttribute("type", "text");
    expect(endInput).toHaveAttribute("placeholder", "YYYY-MM-DD HH:mm");

    expect(
      screen.getByTestId("tournament-create-calendar-startAt"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("tournament-create-calendar-endAt"),
    ).toBeInTheDocument();

    const categoryTrigger = screen.getByTestId(
      "tournament-create-input-categoryId",
    );
    expect(categoryTrigger.tagName).toBe("BUTTON");
    expect(screen.queryByText("Category UUID")).not.toBeInTheDocument();
    expect(screen.getByText("Category")).toBeInTheDocument();
  });

  it("rejects start time less than 1 day after today", async () => {
    render(<TournamentCreateForm onSuccess={vi.fn()} onCancel={vi.fn()} />);

    fireEvent.change(screen.getByTestId("tournament-create-input-title"), {
      target: { value: "Same Day Cup" },
    });

    const soon = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const later = new Date(Date.now() + 4 * 60 * 60 * 1000);
    const pad = (n: number) => n.toString().padStart(2, "0");
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;

    fireEvent.change(screen.getByTestId("tournament-create-input-startAt"), {
      target: { value: fmt(soon) },
    });
    fireEvent.change(screen.getByTestId("tournament-create-input-endAt"), {
      target: { value: fmt(later) },
    });

    fireEvent.click(screen.getByTestId("tournament-create-submit"));

    await waitFor(() => {
      expect(
        screen.getByTestId("tournament-create-error-startAt"),
      ).toHaveTextContent("Start time must be at least 1 day (24 hours) after today.");
    });
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("submits when start time is >= 1 day in the future and end time is after start time", async () => {
    const onSuccess = vi.fn();
    mockCreate.mockResolvedValue({
      tournamentId: "t-new",
      title: "Next Week Cup",
      difficulty: "medium",
      status: "upcoming",
      startAt: "2026-12-05T10:00:00.000Z",
      endAt: "2026-12-05T12:00:00.000Z",
      ownerUserId: "u-1",
      createdAt: "2026-11-29T00:00:00.000Z",
      updatedAt: "2026-11-29T00:00:00.000Z",
    });

    render(<TournamentCreateForm onSuccess={onSuccess} onCancel={vi.fn()} />);

    fireEvent.change(screen.getByTestId("tournament-create-input-title"), {
      target: { value: "Next Week Cup" },
    });

    const futureStart = new Date(Date.now() + 48 * 60 * 60 * 1000);
    const futureEnd = new Date(Date.now() + 50 * 60 * 60 * 1000);
    const pad = (n: number) => n.toString().padStart(2, "0");
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;

    fireEvent.change(screen.getByTestId("tournament-create-input-startAt"), {
      target: { value: fmt(futureStart) },
    });
    fireEvent.change(screen.getByTestId("tournament-create-input-endAt"), {
      target: { value: fmt(futureEnd) },
    });

    fireEvent.click(screen.getByTestId("tournament-create-submit"));

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledTimes(1);
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });
});
