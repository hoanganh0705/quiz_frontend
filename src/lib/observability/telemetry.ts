import * as Sentry from "@sentry/nextjs";

export interface CaptureContext {
  tags?: Readonly<Record<string, string>>;
  contexts?: Readonly<Record<string, unknown>>;
}

export const CAPTURE_SURFACES = {
  useCursorPaginated: "useCursorPaginated",
  useQuizByIdOrSlug: "useQuizByIdOrSlug",
} as const;

export const CAPTURE_REASONS = {
  cursorDecode: "cursor-decode",
  isCorrectLeak: "isCorrect-leak",
} as const;

export type CaptureSurface =
  (typeof CAPTURE_SURFACES)[keyof typeof CAPTURE_SURFACES];

export type CaptureReason =
  (typeof CAPTURE_REASONS)[keyof typeof CAPTURE_REASONS];

export type TelemetryLevel = "debug" | "info" | "warning" | "error";

export interface TelemetryBreadcrumb {
  category: string;
  message?: string;
  level?: TelemetryLevel;
  data?: Record<string, unknown>;
}

export type SentryBreadcrumbType = "api-call" | "error" | "user-action";

export interface AddSentryBreadcrumbOptions {
  categoryPrefix: string;
  quizId?: string | null;
  versionId?: string | null;
}

export type RedactionPath = string;

export function stripUndefined(
  input: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) {
      out[key] = value;
    }
  }
  return out;
}

export function redactValue(
  value: unknown,
  fields: readonly RedactionPath[],
): unknown {
  if (!fields.length) return value;
  if (value === null || typeof value !== "object") return value;

  const seen = new WeakSet<object>();
  const visit = (node: unknown, pathSoFar: readonly string[]): unknown => {
    if (node === null || typeof node !== "object") return node;
    if (seen.has(node as object)) return node;
    seen.add(node as object);

    if (Array.isArray(node)) {
      return node.map((item) => visit(item, pathSoFar));
    }

    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(node as Record<string, unknown>)) {
      const next = [...pathSoFar, key];
      const isRedacted = fields.some(
        (field) => field === next.join(".") || field === key,
      );
      out[key] = isRedacted ? "[redacted]" : visit(v, next);
    }
    return out;
  };
  return visit(value, []);
}

export function captureException(
  error: unknown,
  context?: CaptureContext,
): void {
  try {
    Sentry.captureException(error, {
      ...(context?.tags ? { tags: { ...context.tags } } : {}),
      ...(context?.contexts
        ? {
            contexts: context.contexts as Record<
              string,
              Record<string, unknown>
            >,
          }
        : {}),
    });
  } catch {
    // Telemetry is best-effort and must never throw into callers.
  }
}

export function addBreadcrumb(crumb: TelemetryBreadcrumb): void {
  try {
    Sentry.addBreadcrumb({
      category: crumb.category,
      ...(crumb.message !== undefined ? { message: crumb.message } : {}),
      ...(crumb.level !== undefined ? { level: crumb.level } : {}),
      ...(crumb.data !== undefined ? { data: stripUndefined(crumb.data) } : {}),
    });
  } catch {
    // Telemetry is best-effort and must never throw into callers.
  }
}

export function addSentryBreadcrumb(
  type: SentryBreadcrumbType,
  message: string,
  data: Record<string, unknown> = {},
  options: AddSentryBreadcrumbOptions,
): void {
  const baseData: Record<string, unknown> = { ...data };
  if (options.quizId) baseData.quizId = options.quizId;
  if (options.versionId) baseData.versionId = options.versionId;

  addBreadcrumb({
    category: `${options.categoryPrefix}.${type}`,
    message,
    level: type === "error" ? "error" : "info",
    data: baseData,
  });
}
