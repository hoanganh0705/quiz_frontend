import { orvalCustomInstance, unwrapEnvelope } from "@/lib/api";

export interface AdminDashboardStatsDto {
  readonly totalUsers: number;
  readonly newUsersLast7Days: number;
  readonly totalQuizzes: number;
  readonly publishedQuizzes: number;
  readonly totalAttempts: number;
  readonly completedAttempts: number;
  readonly averageScore: number;
  readonly openTournaments: number;
  readonly auditEventsLast24Hours: number;
  readonly generatedAt: string;
}

export async function getAdminDashboardStats(): Promise<AdminDashboardStatsDto> {
  const response = await orvalCustomInstance<{ data?: AdminDashboardStatsDto }>({
    url: "/api/v1/admin/stats",
    method: "GET",
  });
  return unwrapEnvelope<AdminDashboardStatsDto>(
    response,
    "Admin dashboard stats response missing data envelope",
  );
}
