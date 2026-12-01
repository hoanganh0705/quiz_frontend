import { describe, expect, it } from "vitest";

import {
  isAuthRoute,
  isShellRoute,
  SHELL_PREFIXES,
} from "@/shared/config/routes";

describe("LayoutShell route matching", () => {
  it("includes /instances in SHELL_PREFIXES", () => {
    expect(SHELL_PREFIXES).toContain("/instances");
  });

  it("identifies /instances and subroutes as shell pages", () => {
    expect(isShellRoute("/instances")).toBe(true);
    expect(isShellRoute("/instances/room-123")).toBe(true);
    expect(isShellRoute("/instances/room-123/play")).toBe(true);
  });

  it("identifies root and other shell routes properly", () => {
    expect(isShellRoute("/")).toBe(true);
    expect(isShellRoute("/quizzes")).toBe(true);
    expect(isShellRoute("/tournaments")).toBe(true);
    expect(isShellRoute("/users/01a1fb95-1c96-7972-9586-a4a38421e241")).toBe(
      true,
    );
    expect(isShellRoute(undefined)).toBe(true);
  });

  it("includes /_not-found and unknown 404 paths in main shell pages", () => {
    expect(isShellRoute("/_not-found")).toBe(true);
    expect(isShellRoute("/nonexistent-page")).toBe(true);
    expect(isShellRoute("/social/users/trending")).toBe(true);
  });

  it("does not treat auth or admin routes as main shell pages", () => {
    expect(isShellRoute("/admin")).toBe(false);
    expect(isShellRoute("/admin/users")).toBe(false);
    expect(isShellRoute("/login")).toBe(false);
    expect(isShellRoute("/signup")).toBe(false);
  });

  it("identifies auth pages properly", () => {
    expect(isAuthRoute("/login")).toBe(true);
    expect(isAuthRoute("/signup")).toBe(true);
    expect(isAuthRoute("/instances")).toBe(false);
  });
});
