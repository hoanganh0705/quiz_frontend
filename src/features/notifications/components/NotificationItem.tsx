"use client";

import { createElement, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  Circle,
  Loader2,
  MessageCircle,
  Star,
  Trash2,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";
import { Button } from "@/components/ui/Button";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import {
  useDeleteNotification,
  useMarkNotificationRead,
} from "@/features/notifications/hooks";
import type { Notification } from "@/features/notifications/types";

const TYPE_ICON_MAP: Record<string, LucideIcon> = {
  achievement: Trophy,
  achievement_earned: Trophy,
  badge_earned: Trophy,
  badge_unlocked: Trophy,
  badge_revoked: Trophy,
  rank_achievement: Trophy,
  rank_improvement: Trophy,
  rank_improved: Trophy,
  rank_milestone: Trophy,
  period_winner: Trophy,
  streak_milestone: Star,

  friend_request: Users,
  friend_accepted: Users,
  followed: Users,

  comment_reply: MessageCircle,
  comment_mention: MessageCircle,
  comment_created: MessageCircle,
  quiz_review_received: MessageCircle,
  weekly_summary: MessageCircle,
};

function getNotificationTypeIcon(type: string | undefined): LucideIcon {
  if (!type) return Bell;
  return TYPE_ICON_MAP[type] ?? Bell;
}

function getTypeAccent(type: string | undefined): string {
  switch (type) {
    case "achievement":
    case "achievement_earned":
    case "badge_earned":
    case "badge_unlocked":
    case "rank_achievement":
    case "rank_improvement":
    case "rank_improved":
    case "period_winner":
    case "streak_milestone":
      return "bg-brutal-yellow text-sidebar-accent-foreground";
    case "friend_request":
    case "friend_accepted":
    case "followed":
      return "bg-emerald-400/30 text-foreground";
    case "comment_reply":
    case "comment_mention":
    case "comment_created":
    case "quiz_review_received":
      return "bg-accent text-foreground";
    default:
      return "bg-brutal-yellow-soft text-foreground";
  }
}

function formatRelativeTime(dateString: string | null | undefined): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1_000);
  const diffMins = Math.floor(diffMs / (1_000 * 60));
  const diffHours = Math.floor(diffMs / (1_000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1_000 * 60 * 60 * 24));

  if (diffSec < 30) return "Just now";
  if (diffMins < 1) return `${diffSec}s ago`;
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export function resolveActionTarget(notification: Notification): string | null {
  const metadata = notification.metadata;
  const payload =
    metadata && typeof metadata === "object"
      ? (metadata as Record<string, unknown>)
      : null;

  const pickString = (key: string): string | null =>
    payload &&
    typeof payload[key] === "string" &&
    payload[key].trim().length > 0
      ? (payload[key] as string).trim()
      : null;

  const conversationId =
    pickString("conversationId") ?? pickString("conversation_id");
  const quizSlug = pickString("quizSlug") ?? pickString("quiz_slug");
  const quizId = pickString("quizId") ?? pickString("quiz_id");
  const quizTarget = quizSlug ?? quizId;
  const attemptId = pickString("attemptId") ?? pickString("attempt_id");
  const instanceId = pickString("instanceId") ?? pickString("instance_id");
  const orderId = pickString("orderId") ?? pickString("order_id");
  const reviewId = pickString("reviewId") ?? pickString("review_id");
  const commentId = pickString("commentId") ?? pickString("comment_id");
  const username = pickString("username") ?? pickString("userName");
  const userId = pickString("userId") ?? pickString("user_id");
  const action = pickString("action");
  const type = notification.type as string | undefined;

  if (action === "open_settings_notifications") {
    return "/notifications/preferences";
  }

  // 1. Type-specific routing with entity IDs when available
  switch (type) {
    case "friend_request":
    case "friend_accepted":
    case "followed":
      return "/friends";

    case "achievement":
    case "achievement_earned":
    case "badge_unlocked":
    case "badge_earned":
    case "badge_revoked":
    case "streak_milestone":
      return "/achievements";

    case "rank_achievement":
    case "rank_improvement":
    case "rank_improved":
    case "rank_milestone":
    case "period_winner":
      return "/leaderboard";

    case "comment_reply":
    case "comment_mention":
    case "comment_created":
      if (quizTarget) return `/quizzes/${quizTarget}#comments`;
      break;

    case "quiz_review_received":
      if (quizTarget) return `/quizzes/${quizTarget}#reviews`;
      return "/my-quizzes";

    case "instance_player_joined":
    case "instance_started":
    case "instance_xp_earned":
    case "instance_closed":
    case "instance_player_disconnected":
      return instanceId ? `/instances/${instanceId}` : "/instances";

    case "payment_succeeded":
    case "payment_refunded":
    case "payment_action_required":
      return orderId ? `/payments/${orderId}` : "/vip";

    case "profile_updated":
    case "weekly_summary":
      return "/my-profile";

    case "settings_updated":
      return "/settings";

    case "password_changed":
    case "password_reset_requested":
    case "password_reset_completed":
    case "account_deleted":
    case "session_revoked":
    case "all_other_sessions_revoked":
    case "oauth_linked":
    case "oauth_unlinked":
      return "/settings/security";

    case "system_announcement":
      break;
  }

  // 2. Metadata fallback for generic / system notifications
  if (conversationId) return `/messages?c=${conversationId}`;
  if (quizTarget && reviewId) return `/quizzes/${quizTarget}#reviews`;
  if (quizTarget && commentId) return `/quizzes/${quizTarget}#comments`;
  if (quizTarget) return `/quizzes/${quizTarget}`;
  if (attemptId) return `/quiz-history/${attemptId}`;
  if (instanceId) return `/instances/${instanceId}`;
  if (orderId) return `/payments/${orderId}`;
  if (username) return `/profile/${username}`;
  if (userId) return `/users/${userId}`;

  if (type === "system_announcement") return "/notifications";

  return null;
}

export interface NotificationItemProps {
  notification: Notification;
  onNavigated?: () => void;

  hideDelete?: boolean;

  hideMarkToggle?: boolean;
  className?: string;
}

export function NotificationItem({
  notification,
  onNavigated,
  hideDelete = false,
  hideMarkToggle = false,
  className,
}: NotificationItemProps) {
  const router = useRouter();
  const toast = useToast();
  const lastReadErrorRef = useRef<unknown>(null);
  const lastDeleteErrorRef = useRef<unknown>(null);
  const {
    markRead,
    state: readState,
    error: readError,
  } = useMarkNotificationRead(notification.isRead ? null : notification.id);
  const {
    deleteNotification: removeNotification,
    state: deleteState,
    error: deleteError,
  } = useDeleteNotification(notification.id);

  useEffect(() => {
    if (!readError) {
      lastReadErrorRef.current = null;
      return;
    }
    if (lastReadErrorRef.current === readError) return;
    lastReadErrorRef.current = readError;
    pushErrorToast(toast, readError, "Couldn't mark notification as read");
  }, [readError, toast]);

  useEffect(() => {
    if (!deleteError) {
      lastDeleteErrorRef.current = null;
      return;
    }
    if (lastDeleteErrorRef.current === deleteError) return;
    lastDeleteErrorRef.current = deleteError;
    pushErrorToast(toast, deleteError, "Couldn't delete notification");
  }, [deleteError, toast]);

  const Icon = getNotificationTypeIcon(notification.type);
  const accent = getTypeAccent(notification.type);
  const target = resolveActionTarget(notification);

  const isReadPending = readState === "pending";
  const isDeletePending = deleteState === "pending";

  const handleRowClick = useCallback(async () => {
    if (!notification.isRead) {
      try {
        await markRead();
      } catch {
        // Silent — query revalidation will reconcile.
      }
    }
    if (target) {
      onNavigated?.();
      router.push(target);
    } else {
      onNavigated?.();
    }
  }, [notification.isRead, markRead, target, router, onNavigated]);

  const handleMarkRead = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      try {
        await markRead();
      } catch (err) {
        pushErrorToast(toast, err, "Couldn't mark notification as read");
      }
    },
    [markRead, toast],
  );

  const handleDelete = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      try {
        await removeNotification();
      } catch (err) {
        pushErrorToast(toast, err, "Couldn't delete notification");
      }
    },
    [removeNotification, toast],
  );

  const stopProp = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <div
      role="article"
      aria-label={notification.title}
      data-testid="notification-item"
      data-notification-id={notification.id}
      data-read={notification.isRead ? "true" : "false"}
      onClick={handleRowClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          void handleRowClick();
        }
      }}
      tabIndex={0}
      className={cn(
        "group flex items-start gap-3 px-4 py-3 cursor-pointer focus:bg-accent/50 hover:bg-accent/40 border-b-2 border-border/15 last:border-b-0 transition-colors",
        !notification.isRead && "bg-brutal-yellow-soft/60 dark:bg-accent/40",
        className,
      )}
    >
      <div className="shrink-0 mt-0.5">
        <div
          className={cn(
            "size-9 rounded-xl border-2 border-border brutal-shadow-xs flex items-center justify-center",
            accent,
          )}
        >
          {createElement(Icon, {
            className: "h-4 w-4 stroke-[2.25]",
            "aria-hidden": "true",
          })}
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p
            className={cn(
              "text-sm truncate",
              notification.isRead
                ? "font-semibold text-foreground/85"
                : "font-extrabold text-foreground",
            )}
          >
            {notification.title}
          </p>
          {!notification.isRead && (
            <Circle className="h-2.5 w-2.5 rounded-full bg-brand fill-brand text-border shrink-0" />
          )}
        </div>
        {notification.message && (
          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
            {notification.message}
          </p>
        )}
        <div className="mt-1.5 flex items-center gap-3">
          <span className="font-mono text-[11px] font-medium text-muted-foreground">
            {formatRelativeTime(notification.createdAt)}
          </span>
          {target && (
            <Link
              href={target}
              onClick={(e) => {
                e.stopPropagation();
                if (!notification.isRead) {
                  void markRead().catch(() => undefined);
                }
                onNavigated?.();
              }}
              className="text-xs font-bold text-brand hover:underline focus:underline focus:outline-none"
            >
              Open →
            </Link>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
        {!hideMarkToggle && !notification.isRead && (
          <Button
            variant="ghost"
            size="icon"
            className="size-9 sm:size-8"
            aria-label="Mark as read"
            disabled={isReadPending}
            onClick={handleMarkRead}
            title="Mark as read"
          >
            {isReadPending ? (
              <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
            ) : (
              <CheckCheck
                className="h-3 w-3 sm:h-4 sm:w-4 text-blue-500"
                aria-hidden="true"
              />
            )}
          </Button>
        )}

        {!hideDelete && (
          <Button
            variant="ghost"
            size="icon"
            className="size-9 sm:size-8 hover:bg-red-100 dark:hover:bg-red-900/30"
            aria-label="Delete notification"
            disabled={isDeletePending}
            onClick={(e) => {
              stopProp(e);
              void handleDelete(e);
            }}
            title="Delete"
          >
            {isDeletePending ? (
              <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
            ) : (
              <Trash2
                className="h-3 w-3 sm:h-4 sm:w-4 text-destructive"
                aria-hidden="true"
              />
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
