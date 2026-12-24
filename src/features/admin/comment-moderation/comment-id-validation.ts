import {
  isSelfAction,
  UUID_REGEX,
  validateUuid,
} from "@/shared/utils/uuid";

import type {
  UuidValidationReason,
  UuidValidationResult,
} from "@/shared/utils/uuid";

export const COMMENT_ID_UUID_REGEX: RegExp = UUID_REGEX;

export type CommentIdValidationReason = UuidValidationReason;
export type CommentIdValidationResult =
  | { ok: true }
  | { ok: false; reason: CommentIdValidationReason };

export function validateCommentId(value: unknown): CommentIdValidationResult {
  const result: UuidValidationResult = validateUuid(value);
  return result.ok ? { ok: true } : result;
}

export const isCommentSelfModerationAttempt = isSelfAction;
