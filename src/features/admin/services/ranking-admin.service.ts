import { orvalCustomInstance } from "@/lib/api/core/custom-instance";

export type AdminRankingPeriod = "daily" | "weekly" | "monthly" | "all_time";
export type ResettableRankingPeriod = "daily" | "weekly" | "monthly";

export interface RankingRecalculateRequestDto {
  period?: AdminRankingPeriod;
}

export interface RankingRecalculateResponseDto {
  message: string;
  period?: AdminRankingPeriod | null;
  status: "queued" | "running" | "completed" | "failed";
  startedAt: string;
}

export interface RankingPeriodResetRequestDto {
  period?: ResettableRankingPeriod;
}

export interface RankingPeriodResetResponseDto {
  message: string;
  periodId: string;
  resetAt: string;
  affectedUsers: number;
}

export interface ConsistencyReportIssueDto {
  type: string;
  userId?: string | null;
  description: string;
  severity: string;
}

export interface RankingConsistencyCheckResponseDto {
  totalIssues?: number;
  fixed?: number;
  issues?: ConsistencyReportIssueDto[];

  status?: "ok" | "warning" | "error";
  severity?: "low" | "medium" | "high";
  issueCount?: number;
  primaryIssue?: string;
  checkedAt?: string;
}

interface RawRecalculateWireDto {
  message?: string;
  period?: AdminRankingPeriod | null;
}

interface RawPeriodResetWireDto {
  message?: string;
  period?: string;
  usersAffected?: number;
}

/**
 * Triggers ranking recalculation.
 * @throws {ApiError} OPERATION_RUNNING
 * @throws {ApiError} OPERATION_COOLDOWN
 */
export async function recalculateRanking(
  input: RankingRecalculateRequestDto = {},
): Promise<RankingRecalculateResponseDto> {
  const wire = await orvalCustomInstance<
    { data?: RawRecalculateWireDto } | RawRecalculateWireDto
  >({
    url: "/api/v1/admin/ranking/recalculate",
    method: "POST",
    params: input.period ? { period: input.period } : undefined,
  });
  const data =
    wire && "data" in wire && wire.data
      ? wire.data
      : (wire as RawRecalculateWireDto);
  return {
    message: data.message ?? "Ranking recalculation completed.",
    period: data.period ?? input.period ?? null,
    status: "completed",
    startedAt: new Date().toISOString(),
  };
}

/**
 * Resets a ranking period.
 * @throws {ApiError} IRREVERSIBLE_CONFIRM_REQUIRED
 */
export async function resetRankingPeriod(
  input: RankingPeriodResetRequestDto = {},
): Promise<RankingPeriodResetResponseDto> {
  const wire = await orvalCustomInstance<
    { data?: RawPeriodResetWireDto } | RawPeriodResetWireDto
  >({
    url: "/api/v1/admin/ranking/reset",
    method: "POST",
    params: input.period ? { period: input.period } : undefined,
  });
  const data =
    wire && "data" in wire && wire.data
      ? wire.data
      : (wire as RawPeriodResetWireDto);
  return {
    message: data.message ?? "Ranking period reset completed.",
    periodId: data.period ?? input.period ?? "all",
    resetAt: new Date().toISOString(),
    affectedUsers: data.usersAffected ?? 0,
  };
}

export async function checkRankingConsistency(): Promise<RankingConsistencyCheckResponseDto> {
  const wire = await orvalCustomInstance<{
    data?: RankingConsistencyCheckResponseDto;
  }>({
    url: "/api/v1/admin/ranking/consistency-check",
    method: "POST",
  });
  const raw = wire as
    | { data?: RankingConsistencyCheckResponseDto }
    | RankingConsistencyCheckResponseDto;
  const data =
    "data" in raw && raw.data ? raw.data : (raw as RankingConsistencyCheckResponseDto);

  const total = data.totalIssues ?? data.issueCount ?? 0;
  return {
    ...data,
    totalIssues: total,
    issueCount: total,
    fixed: data.fixed ?? 0,
    issues: data.issues ?? [],
    status: total === 0 ? "ok" : "warning",
    severity: (data.issues?.[0]?.severity as "low" | "medium" | "high") ?? "low",
    checkedAt: data.checkedAt ?? new Date().toISOString(),
  };
}
