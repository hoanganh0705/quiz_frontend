/** RFC 4122 / 9562 UUID (versions 1-8, variant 8/9/a/b). */
export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Loose 8-4-4-4-12 hex UUID shape (accepts nil/test UUIDs). */
export const UUID_SHAPE_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type UuidValidationReason = "not-a-string" | "invalid-uuid";

export type UuidValidationResult =
  | { ok: true; value: string }
  | { ok: false; reason: UuidValidationReason };

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && UUID_REGEX.test(value);
}

export function isUuidShape(value: unknown): value is string {
  return (
    typeof value === "string" && value.length > 0 && UUID_SHAPE_REGEX.test(value)
  );
}

export function validateUuid(value: unknown): UuidValidationResult {
  if (typeof value !== "string" || value.trim().length === 0) {
    return { ok: false, reason: "not-a-string" };
  }
  if (!UUID_REGEX.test(value)) {
    return { ok: false, reason: "invalid-uuid" };
  }
  return { ok: true, value };
}

export function isSelfAction(
  targetUserId: string | null | undefined,
  currentUserId: string | null | undefined,
): boolean {
  if (typeof targetUserId !== "string" || targetUserId.length === 0) {
    return false;
  }
  if (typeof currentUserId !== "string" || currentUserId.length === 0) {
    return false;
  }
  return targetUserId === currentUserId;
}
