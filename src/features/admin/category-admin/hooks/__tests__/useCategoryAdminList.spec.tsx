import { createElement } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCategoryAdminList } from "../useCategoryAdminList";

import type { ReactNode } from "react";

const mockListCategories = vi.fn();
const mockQueryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

vi.mock("@/providers/QueryProvider", () => ({
  getQueryClient: () => mockQueryClient,
}));

vi.mock("@/features/categories/services/categories.service", () => ({
  listCategories: (...args: unknown[]) => mockListCategories(...args),
}));

function wrapper({ children }: { children: ReactNode }) {
  return createElement(
    QueryClientProvider,
    { client: mockQueryClient },
    children,
  );
}

describe("useCategoryAdminList", () => {
  beforeEach(() => {
    mockQueryClient.clear();
    vi.clearAllMocks();
  });

  it("separates active and soft-deleted categories from listCategories", async () => {
    mockListCategories.mockResolvedValueOnce({
      data: [
        {
          categoryId: "cat-1",
          name: "Alpha",
          description: null,
          slug: "alpha",
          imageUrl: null,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        {
          categoryId: "cat-2",
          name: "Archived",
          description: null,
          slug: "archived",
          imageUrl: null,
          createdAt: "2026-01-02T00:00:00.000Z",
          updatedAt: "2026-01-02T00:00:00.000Z",
          deletedAt: "2026-01-03T00:00:00.000Z",
        },
      ],
    });

    const { result } = renderHook(() => useCategoryAdminList(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.all).toHaveLength(2);
    });

    expect(mockListCategories).toHaveBeenCalledWith({
      cursor: undefined,
      limit: 100,
    });
    expect(result.current.active.map((c) => c.categoryId)).toEqual(["cat-1"]);
    expect(result.current.softDeleted.map((c) => c.categoryId)).toEqual([
      "cat-2",
    ]);
  });
});
