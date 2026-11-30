import { addBreadcrumb, redactValue } from "./telemetry";

import type { RedactionPath } from "./telemetry";

export const EPIC_7_1_BREADCRUMB_CATEGORY = "admin:7.1" as const;

export const ADMIN_EPIC_7_1_VERSION = "1.0.0" as const;

export type AdminBreadcrumbStatus =
  | "started"
  | "success"
  | "failure"
  | "skipped";

export type { RedactionPath };
export { redactValue };

export interface AddAdminBreadcrumbInput {
  action: string;
  route: string;
  targetType?: string;
  targetId?: string;
  status: AdminBreadcrumbStatus;
  durationMs: number;
  code?: string;
  requestId?: string;
  correlationId?: string;
  redactedPayload?: unknown;
  redactFields?: readonly RedactionPath[];
}

export interface AddAdminAuditBreadcrumbInput {
  action: string;
  route: string;
  before: unknown;
  after: unknown;
  status: AdminBreadcrumbStatus;
  durationMs: number;
  requestId?: string;
  correlationId?: string;
}

export function addAdminBreadcrumb(input: AddAdminBreadcrumbInput): void {
  addBreadcrumb({
    category: EPIC_7_1_BREADCRUMB_CATEGORY,
    data: {
      action: input.action,
      route: input.route,
      status: input.status,
      durationMs: input.durationMs,
      epic: ADMIN_EPIC_7_1_VERSION,
      targetType: input.targetType,
      targetId: input.targetId,
      code: input.code,
      requestId: input.requestId,
      correlationId: input.correlationId,
      redactedPayload:
        input.redactedPayload !== undefined
          ? redactValue(input.redactedPayload, input.redactFields ?? [])
          : undefined,
    },
  });
}

export function addAdminAuditBreadcrumb(
  input: AddAdminAuditBreadcrumbInput,
): void {
  addBreadcrumb({
    category: EPIC_7_1_BREADCRUMB_CATEGORY,
    data: {
      action: input.action,
      route: input.route,
      before: input.before,
      after: input.after,
      status: input.status,
      durationMs: input.durationMs,
      epic: ADMIN_EPIC_7_1_VERSION,
      requestId: input.requestId,
      correlationId: input.correlationId,
    },
  });
}

export function addTagAdminBreadcrumb(
  input: Omit<AddAdminBreadcrumbInput, "targetType">,
): void {
  addAdminBreadcrumb({ ...input, targetType: "tag" });
}

export function addCategoryAdminBreadcrumb(
  input: Omit<AddAdminBreadcrumbInput, "targetType">,
): void {
  addAdminBreadcrumb({ ...input, targetType: "category" });
}

export function addReviewModerationBreadcrumb(
  input: Omit<AddAdminBreadcrumbInput, "targetType">,
): void {
  addAdminBreadcrumb({ ...input, targetType: "review-report" });
}

export function addCommentModerationBreadcrumb(
  input: Omit<AddAdminBreadcrumbInput, "targetType">,
): void {
  addAdminBreadcrumb({ ...input, targetType: "comment" });
}

export function addRankingAdminBreadcrumb(
  input: Omit<AddAdminBreadcrumbInput, "targetType">,
): void {
  addAdminBreadcrumb({ ...input, targetType: "ranking" });
}

export function addAchievementAdminBreadcrumb(
  input: Omit<AddAdminBreadcrumbInput, "targetType">,
): void {
  addAdminBreadcrumb({ ...input, targetType: "achievement" });
}

export function addTournamentAdminBreadcrumb(
  input: Omit<AddAdminBreadcrumbInput, "targetType">,
): void {
  addAdminBreadcrumb({ ...input, targetType: "tournament" });
}

export function addRoleGrantBreadcrumb(
  input: Omit<AddAdminBreadcrumbInput, "targetType">,
): void {
  addAdminBreadcrumb({ ...input, targetType: "role" });
}
