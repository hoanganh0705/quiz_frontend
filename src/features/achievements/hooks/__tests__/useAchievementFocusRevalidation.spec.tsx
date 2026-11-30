import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAchievementFocusRevalidation } from "@/features/achievements/hooks/useAchievementFocusRevalidation";
import { ACHIEVEMENT_CACHE_KEYS } from "@/features/achievements/query-keys";

const mockInvalidateQueries = vi.fn().mockResolvedValue(undefined);
vi.mock("@/providers/QueryProvider", () => ({
  getQueryClient: () => ({
    invalidateQueries: mockInvalidateQueries,
  }),
}));

describe("useAchievementFocusRevalidation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("installs a focus listener on mount", () => {
    const addSpy = vi.spyOn(window, "addEventListener");

    renderHook(() => useAchievementFocusRevalidation());

    expect(addSpy).toHaveBeenCalledWith("focus", expect.any(Function));
  });

  it("invalidates catalog prefix, my-badges, and history prefix on focus", () => {
    renderHook(() => useAchievementFocusRevalidation());

    act(() => {
      window.dispatchEvent(new Event("focus"));
    });

    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ACHIEVEMENT_CACHE_KEYS.catalogAll(),
    });
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ACHIEVEMENT_CACHE_KEYS.myBadges(),
    });
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ACHIEVEMENT_CACHE_KEYS.historyAll(),
    });
    expect(mockInvalidateQueries).toHaveBeenCalledTimes(3);
  });

  it("removes the focus listener on unmount", () => {
    const removeSpy = vi.spyOn(window, "removeEventListener");

    const { unmount } = renderHook(() => useAchievementFocusRevalidation());
    unmount();

    expect(removeSpy).toHaveBeenCalledWith("focus", expect.any(Function));
  });
});
