import { describe, expect, it } from "vitest";

import {
  FORMATTED_DATE_PLACEHOLDER,
  formatRelativeTime,
  formatShortDate,
  formatTimestamp,
} from "@/shared/utils/date-utils";
import { getInitials } from "@/shared/utils/entity-decoration";
import {
  formatDurationMs,
  formatDurationSeconds,
} from "@/shared/utils/format-duration";
import {
  isSelfAction,
  isUuid,
  isUuidShape,
  validateUuid,
} from "@/shared/utils/uuid";

describe("shared/utils/uuid", () => {
  const validV4 = "550e8400-e29b-41d4-a716-446655440000";
  const nilUuid = "00000000-0000-0000-0000-000000000000";

  it("validates RFC 4122 UUIDs strictly with isUuid", () => {
    expect(isUuid(validV4)).toBe(true);
    expect(isUuid(nilUuid)).toBe(false);
    expect(isUuid("not-a-uuid")).toBe(false);
    expect(isUuid("")).toBe(false);
    expect(isUuid(null)).toBe(false);
  });

  it("accepts nil/test UUIDs with isUuidShape", () => {
    expect(isUuidShape(validV4)).toBe(true);
    expect(isUuidShape(nilUuid)).toBe(true);
    expect(isUuidShape("abc")).toBe(false);
  });

  it("returns structured reasons from validateUuid", () => {
    expect(validateUuid(validV4)).toEqual({ ok: true, value: validV4 });
    expect(validateUuid("")).toEqual({ ok: false, reason: "not-a-string" });
    expect(validateUuid(123)).toEqual({ ok: false, reason: "not-a-string" });
    expect(validateUuid("bad")).toEqual({ ok: false, reason: "invalid-uuid" });
  });

  it("detects self-actions safely", () => {
    expect(isSelfAction("u1", "u1")).toBe(true);
    expect(isSelfAction("u1", "u2")).toBe(false);
    expect(isSelfAction(null, null)).toBe(false);
    expect(isSelfAction("", "")).toBe(false);
  });
});

describe("shared/utils/format-duration", () => {
  it("formats seconds, minutes, and hours", () => {
    expect(formatDurationSeconds(-5)).toBe("0s");
    expect(formatDurationSeconds(Number.NaN)).toBe("0s");
    expect(formatDurationSeconds(45)).toBe("45s");
    expect(formatDurationSeconds(120)).toBe("2m");
    expect(formatDurationSeconds(150)).toBe("2m 30s");
    expect(formatDurationSeconds(3600)).toBe("1h");
    expect(formatDurationSeconds(5400)).toBe("1h 30m");
  });

  it("converts milliseconds via formatDurationMs", () => {
    expect(formatDurationMs(90_000)).toBe("1m 30s");
    expect(formatDurationMs(-100)).toBe("0s");
  });
});

describe("shared/utils/date-utils", () => {
  it("returns placeholder for null, undefined, or invalid dates", () => {
    expect(formatShortDate(null)).toBe(FORMATTED_DATE_PLACEHOLDER);
    expect(formatTimestamp(undefined)).toBe(FORMATTED_DATE_PLACEHOLDER);
    expect(formatRelativeTime(null)).toBe(FORMATTED_DATE_PLACEHOLDER);
    expect(formatRelativeTime("invalid")).toBe(FORMATTED_DATE_PLACEHOLDER);
  });
});

describe("shared/utils/entity-decoration.getInitials", () => {
  it("extracts initials from single and multi-word names", () => {
    expect(getInitials("Ada Lovelace")).toBe("AL");
    expect(getInitials("quizmaster")).toBe("QU");
    expect(getInitials("  ")).toBe("?");
    expect(getInitials(null, "U")).toBe("U");
  });
});
