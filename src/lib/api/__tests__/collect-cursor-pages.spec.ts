import { describe, expect, it, vi } from "vitest";

import { collectAllCursorPages } from "../collect-cursor-pages";

describe("collectAllCursorPages", () => {
  it("walks cursor pages until hasNextPage is false and deduplicates by id", async () => {
    const fetchPage = vi
      .fn()
      .mockResolvedValueOnce({
        data: [
          { id: "c-1", name: "Alpha" },
          { id: "c-2", name: "Beta" },
        ],
        meta: {
          pagination: {
            nextCursor: "cursor-2",
            hasNextPage: true,
          },
        },
      })
      .mockResolvedValueOnce({
        data: [
          { id: "c-2", name: "Beta (duplicate)" },
          { id: "c-101", name: "Omega" },
        ],
        meta: {
          pagination: {
            nextCursor: null,
            hasNextPage: false,
          },
        },
      });

    const items = await collectAllCursorPages<{ id: string; name: string }>(
      fetchPage,
      {
        getId: (item) => item.id,
      },
    );

    expect(fetchPage).toHaveBeenNthCalledWith(1, undefined);
    expect(fetchPage).toHaveBeenNthCalledWith(2, "cursor-2");
    expect(items).toEqual([
      { id: "c-1", name: "Alpha" },
      { id: "c-2", name: "Beta" },
      { id: "c-101", name: "Omega" },
    ]);
  });
});
