export type UnwrapEnvelopeKind =
  | "null"
  | "primitive"
  | "envelope"
  | "passthrough";

export type UnwrapEnvelopeResult<T> =
  | { readonly kind: "null" }
  | { readonly kind: "primitive"; readonly value: unknown }
  | { readonly kind: "envelope"; readonly value: T | null }
  | { readonly kind: "passthrough"; readonly value: unknown };

/**
 * Non-throwing envelope discriminator for payloads whose shape may vary
 * (`{ data: T | null }`, `null`, primitive, or raw passthrough object).
 *
 * For standard typed Orval endpoints that must always return `{ data: T }`,
 * use `unwrapEnvelope(envelope, missingMessage)` from `@/lib/api`.
 */
export function inspectEnvelope<T = unknown>(
  payload: unknown,
): UnwrapEnvelopeResult<T> {
  if (payload === null || payload === undefined) {
    return { kind: "null" };
  }

  if (typeof payload !== "object") {
    return { kind: "primitive", value: payload };
  }

  if ("data" in payload) {
    return { kind: "envelope", value: (payload as { data: T | null }).data };
  }

  return { kind: "passthrough", value: payload };
}

export function isEnvelopeResult<T>(
  result: UnwrapEnvelopeResult<T>,
): result is { readonly kind: "envelope"; readonly value: T | null } {
  return result.kind === "envelope";
}

export function isNullResult<T>(
  result: UnwrapEnvelopeResult<T>,
): result is { readonly kind: "null" } {
  return result.kind === "null";
}
