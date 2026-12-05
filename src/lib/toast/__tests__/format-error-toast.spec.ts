import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/core/ApiError";
import { formatErrorForToast, pushErrorToast } from "@/lib/toast";

describe("formatErrorForToast", () => {
  it("formats 429 rate-limit errors as warning with retryAfter", () => {
    const err = ApiError.fromInput({
      status: 429,
      code: "GLOBAL_RATE_LIMITED",
      title: "Too Many Requests",
      message: "Too Many Requests",
      retryAfter: 12,
    });

    const formatted = formatErrorForToast(err, "Couldn't send request");
    expect(formatted.variant).toBe("warning");
    expect(formatted.title).toBe("Couldn't send request");
    expect(formatted.body).toContain("12 seconds");
  });

  it("formats 401 errors as session expired", () => {
    const err = ApiError.fromInput({
      status: 401,
      code: "GLOBAL_UNAUTHENTICATED",
      title: "Unauthorized",
      message: "Unauthorized",
    });

    const formatted = formatErrorForToast(err);
    expect(formatted.variant).toBe("error");
    expect(formatted.title).toBe("Session expired");
    expect(formatted.body).toContain("sign in again");
  });

  it("formats 403 and 404 with specific detail when informative", () => {
    const forbidden = ApiError.fromInput({
      status: 403,
      code: "GLOBAL_FORBIDDEN",
      title: "Forbidden",
      message: "Only the room host can close this match.",
    });
    expect(formatErrorForToast(forbidden, "Action blocked").body).toBe(
      "Only the room host can close this match.",
    );

    const notFound = ApiError.fromInput({
      status: 404,
      code: "GLOBAL_NOT_FOUND",
      title: "Not Found",
      message: "Not Found",
    });
    expect(formatErrorForToast(notFound).body).toContain("not found");

    const unknownNotFound = ApiError.fromInput({
      status: 404,
      code: "CUSTOM_MISSING_ENTITY",
      title: "Not Found",
      message: "Not Found",
    });
    expect(formatErrorForToast(unknownNotFound).body).toContain(
      "could not be found",
    );
  });

  it("never leaks internal 500 error strings to users", () => {
    const err = ApiError.fromInput({
      status: 500,
      code: "GLOBAL_INTERNAL_ERROR",
      title: "Internal Server Error",
      message: "SequelizeDatabaseError: relation users does not exist",
    });

    const formatted = formatErrorForToast(err, "Save failed");
    expect(formatted.variant).toBe("error");
    expect(formatted.title).toBe("Save failed");
    expect(formatted.body).not.toContain("Sequelize");
    expect(formatted.body).toContain("try again");
  });

  it("formats network failures clearly", () => {
    const formatted = formatErrorForToast(
      new Error("Failed to fetch"),
      "Refresh failed",
    );
    expect(formatted.variant).toBe("error");
    expect(formatted.title).toBe("Refresh failed");
    expect(formatted.body).toContain("internet connection");
  });

  it("uses informative client Error messages and falls back on generic ones", () => {
    expect(
      formatErrorForToast(
        new Error("Clipboard permission was denied."),
        "Copy failed",
      ),
    ).toMatchObject({
      title: "Copy failed",
      body: "Clipboard permission was denied.",
      variant: "error",
    });

    expect(
      formatErrorForToast(new Error("UnknownError"), {
        fallbackTitle: "Action failed",
        fallbackBody: "Please retry.",
      }),
    ).toMatchObject({
      title: "Action failed",
      body: "Please retry.",
      variant: "error",
    });
  });

  it("pushErrorToast dispatches formatted payload through toast.push", () => {
    const push = vi.fn().mockReturnValue("toast-1");
    const err = ApiError.fromInput({
      status: 400,
      code: "GLOBAL_VALIDATION_FAILED",
      title: "Bad Request",
      message: "Title must be at least 3 characters.",
    });

    const id = pushErrorToast({ push }, err, "Couldn't create quiz");
    expect(id).toBe("toast-1");
    expect(push).toHaveBeenCalledWith({
      title: "Couldn't create quiz",
      body: "Title must be at least 3 characters.",
      variant: "error",
    });
  });
});
