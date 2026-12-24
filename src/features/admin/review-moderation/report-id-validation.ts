import {
  isSelfAction,
  UUID_REGEX,
  validateUuid,
} from "@/shared/utils/uuid";

import type {
  UuidValidationReason,
  UuidValidationResult,
} from "@/shared/utils/uuid";

export const REPORT_ID_UUID_REGEX: RegExp = UUID_REGEX;

export type ReportIdValidationReason = UuidValidationReason;
export type ReportIdValidationResult =
  | { ok: true }
  | { ok: false; reason: ReportIdValidationReason };

export function validateReportId(value: unknown): ReportIdValidationResult {
  const result: UuidValidationResult = validateUuid(value);
  return result.ok ? { ok: true } : result;
}

export const isSelfModerationAttempt = isSelfAction;
