"use client";

import { useCallback, useEffect } from "react";

import { addAchievementAdminBreadcrumb } from "@/lib/observability/admin-telemetry";

import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { AdminRoleGuard } from "@/features/admin/components/AdminRoleGuard";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

import {
  handleAchievementAdminInvalidation,
  subscribeAchievementAdminInvalidate,
} from "../broadcast";
import { validateUserId } from "../validation";
import {
  AchievementAdminBadgeList,
  ReevaluateButton,
  ReevaluateResultSummary,
  ReevaluateRunningIndicator,
  UserAchievementHistoryPanel,
} from "./";

const PAGE_TITLE = "Manage user achievements";
const PAGE_DESCRIPTION =
  "View a user's badges, history, and re-evaluate their achievements.";

export interface AchievementAdminUserPageProps {
  userId: string;
}

export function AchievementAdminUserPage({
  userId,
}: AchievementAdminUserPageProps): React.ReactElement {
  const validation = validateUserId(userId);
  const isValid = validation.ok;

  useEffect(() => {
    if (!isValid) return;

    addAchievementAdminBreadcrumb({
      route: "achievement-admin.mount",
      action: "achievement-admin.mount",
      targetId: userId,
      status: "started",
      durationMs: 0,
    });

    return () => {
      addAchievementAdminBreadcrumb({
        route: "achievement-admin.unmount",
        action: "achievement-admin.unmount",
        targetId: userId,
        status: "skipped",
        durationMs: 0,
      });
    };
  }, [isValid, userId]);

  useEffect(() => {
    if (!isValid) return;

    const unsubscribe = subscribeAchievementAdminInvalidate(
      handleAchievementAdminInvalidation,
    );

    return unsubscribe;
  }, [isValid, userId]);

  const handleReevaluateCompleted = useCallback(() => {
    // The lifecycle hook handles query invalidation internally.
    // This callback exists so the page can extend behaviour (e.g. analytics)
    // without coupling the button to the list.
  }, []);

  if (!isValid) {
    return (
      <div className={PAGE_CONTAINER_CLASS}>
        <AdminPageHeader
          title="Invalid user"
          description="The user ID provided is not valid. Please check the URL."
        />
      </div>
    );
  }

  return (
    <AdminRoleGuard>
      <div className={`${PAGE_CONTAINER_CLASS} space-y-8`}>
        {/* Page header with re-evaluate action */}
        <div className="space-y-4">
          <AdminPageHeader title={PAGE_TITLE} description={PAGE_DESCRIPTION} />

          {/* Re-evaluate affordance */}
          <div className="rounded-md border border-border bg-card p-4">
            <p className="mb-3 text-sm font-medium text-foreground">
              Re-evaluation
            </p>
            <ReevaluateButton
              userId={userId}
              onCompleted={handleReevaluateCompleted}
            />
            <ReevaluateRunningIndicator userId={userId} />
            <ReevaluateResultSummary userId={userId} />
          </div>
        </div>

        {/* Badge list */}
        <section aria-labelledby="badge-list-heading">
          <h2
            id="badge-list-heading"
            className="mb-3 text-sm font-semibold text-foreground"
          >
            Badges
          </h2>
          <AchievementAdminBadgeList userId={userId} />
        </section>

        {/* Achievement history */}
        <section aria-labelledby="history-heading">
          <h2
            id="history-heading"
            className="mb-3 text-sm font-semibold text-foreground"
          >
            Badge history
          </h2>
          <UserAchievementHistoryPanel userId={userId} />
        </section>
      </div>
    </AdminRoleGuard>
  );
}
