export const ADMIN_DASHBOARD_KEYS = {
  all: ["admin", "dashboard"] as const,
  stats: () => ["admin", "dashboard", "stats"] as const,
};
