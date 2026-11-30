export const USERS_KEYS = {
  all: ["users"] as const,
  me: () => ["users", "me"] as const,
  myProfileBundle: () => ["users", "me", "profile-bundle"] as const,
  profileBundle: (userId: string) =>
    ["users", userId, "profile-bundle"] as const,
  byUsername: (username: string) =>
    ["users", "by-username", username.toLowerCase()] as const,
  myActivity: () => ["users", "me", "activity"] as const,
  myAnalytics: () => ["users", "me", "analytics"] as const,
  myRanking: () => ["users", "me", "ranking"] as const,
  recentlyPlayed: (limit: number) =>
    ["users", "me", "recently-played-quizzes", { limit }] as const,
  quizAnalytics: (userId: string) =>
    ["users", userId, "quiz-analytics"] as const,
  quizAnalyticsDisabled: () => ["users", "quiz-analytics", "disabled"] as const,
  quizzes: (
    userId: string,
    status: string = "all",
    limit: number | null = null,
  ) => ["users", userId, "quizzes", status, limit] as const,
  quizzesDisabled: () => ["users", "__no_user__", "quizzes"] as const,
} as const;
