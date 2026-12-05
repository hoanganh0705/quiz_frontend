import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  MAX_VISIBLE_TOASTS,
  TOAST_DEDUP_WINDOW_MS,
  ToastProvider,
  useToast,
} from "@/providers/ToastProvider";

import type { ToastContextValue } from "@/providers/ToastProvider";

function ToastHarness({
  onReady,
}: {
  onReady: (toast: ToastContextValue) => void;
}) {
  const toast = useToast();
  onReady(toast);
  return null;
}

function mountToast(): ToastContextValue {
  let ctx!: ToastContextValue;
  render(
    <ToastProvider>
      <ToastHarness
        onReady={(toast) => {
          ctx = toast;
        }}
      />
    </ToastProvider>,
  );
  return ctx;
}

describe("<ToastProvider />", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("renders semantic variants with appropriate ARIA roles", () => {
    const toast = mountToast();

    act(() => {
      toast.error("Save failed", "Could not save your changes.");
      toast.warning("Rate limited", "Please wait a moment.");
      toast.success("Saved", "Profile updated.");
      toast.info("Tip", "You can use keyboard shortcuts.");
    });

    const viewport = screen.getByTestId("toast-viewport");
    const cards = viewport.querySelectorAll('[data-testid^="toast-toast-"]');
    expect(cards).toHaveLength(4);

    expect(cards[0]).toHaveAttribute("data-toast-variant", "error");
    expect(cards[0]).toHaveAttribute("role", "alert");
    expect(cards[0]).toHaveAttribute("aria-live", "assertive");

    expect(cards[1]).toHaveAttribute("data-toast-variant", "warning");
    expect(cards[1]).toHaveAttribute("role", "alert");
    expect(cards[1]).toHaveAttribute("aria-live", "polite");

    expect(cards[2]).toHaveAttribute("data-toast-variant", "success");
    expect(cards[2]).toHaveAttribute("role", "status");

    expect(cards[3]).toHaveAttribute("data-toast-variant", "info");
    expect(cards[3]).toHaveAttribute("role", "status");
  });

  it("preserves backward-compatible push() with default variant", () => {
    const toast = mountToast();

    act(() => {
      toast.push({
        title: "Legacy notice",
        body: "Still works",
        durationMs: 3000,
      });
    });

    const card = screen
      .getByTestId("toast-viewport")
      .querySelector('[data-testid^="toast-toast-"]');
    expect(card).not.toBeNull();
    expect(card).toHaveAttribute("data-toast-variant", "default");
    expect(card).toHaveTextContent("Legacy notice");
    expect(card).toHaveTextContent("Still works");
  });

  it("deduplicates identical toasts within the dedup window", () => {
    vi.useFakeTimers();
    const toast = mountToast();

    let firstId = "";
    let secondId = "";
    act(() => {
      firstId = toast.error("Network error", "Check your connection.");
      secondId = toast.error("Network error", "Check your connection.");
    });

    expect(secondId).toBe(firstId);
    expect(
      screen
        .getByTestId("toast-viewport")
        .querySelectorAll('[data-testid^="toast-toast-"]'),
    ).toHaveLength(1);

    act(() => {
      vi.advanceTimersByTime(TOAST_DEDUP_WINDOW_MS + 50);
      toast.error("Network error", "Check your connection.");
    });

    expect(
      screen
        .getByTestId("toast-viewport")
        .querySelectorAll('[data-testid^="toast-toast-"]'),
    ).toHaveLength(2);
  });

  it("enforces MAX_VISIBLE_TOASTS by evicting the oldest toast", () => {
    const toast = mountToast();

    act(() => {
      for (let i = 1; i <= MAX_VISIBLE_TOASTS + 2; i += 1) {
        toast.info(`Notice ${i}`, `Body ${i}`);
      }
    });

    const viewport = screen.getByTestId("toast-viewport");
    const cards = viewport.querySelectorAll('[data-testid^="toast-toast-"]');
    expect(cards).toHaveLength(MAX_VISIBLE_TOASTS);
    expect(viewport).not.toHaveTextContent("Notice 1");
    expect(viewport).not.toHaveTextContent("Notice 2");
    expect(viewport).toHaveTextContent(`Notice ${MAX_VISIBLE_TOASTS + 2}`);
  });

  it("dismisses a toast on button click and auto-dismisses after durationMs", () => {
    vi.useFakeTimers();
    const toast = mountToast();

    let id = "";
    act(() => {
      id = toast.success("Done", "Completed.", 2000);
    });

    expect(screen.getByTestId(`toast-${id}`)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId(`toast-dismiss-${id}`));
    expect(screen.queryByTestId(`toast-${id}`)).toBeNull();

    let autoId = "";
    act(() => {
      autoId = toast.info("Auto", "Will disappear", 1500);
    });
    expect(screen.getByTestId(`toast-${autoId}`)).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.queryByTestId(`toast-${autoId}`)).toBeNull();
  });
});
