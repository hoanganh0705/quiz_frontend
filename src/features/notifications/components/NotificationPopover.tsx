"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, Loader2, Trash2 } from "lucide-react";
import { getQueryClient } from "@/providers/QueryProvider";

import {
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/DropdownMenu";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { Button } from "@/components/ui/Button";

import { useNotifications } from "@/features/notifications/hooks/useNotifications";
import {
  markAllNotificationsRead,
  deleteAllNotifications,
} from "@/features/notifications/services/notifications.service";
import { ApiError, coerceToApiError } from "@/lib/api";

import {
  NOTIFICATION_CACHE_KEYS,
  type NotificationListFilters,
} from "@/features/notifications/types/notification.types";

import { NotificationItem } from "./NotificationItem";
import {
  NotificationEmptyState,
  NotificationErrorState,
  NotificationListSkeleton,
} from "./shared";

const DEFAULT_LIMIT = 5;
const POPOVER_FILTERS: NotificationListFilters = {
  unreadOnly: false,
  limit: DEFAULT_LIMIT,
};

export interface NotificationPopoverProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function NotificationPopover({
  isOpen = true,
  onClose,
}: NotificationPopoverProps) {
  const { items, isLoading, error, refresh, loadMore, hasMore } =
    useNotifications(POPOVER_FILTERS);

  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      void refresh();
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, refresh]);

  const [markAllState, setMarkAllState] = useState<{
    pending: boolean;
    error: ApiError | null;
  }>({ pending: false, error: null });

  const [deleteAllState, setDeleteAllState] = useState<{
    pending: boolean;
    error: ApiError | null;
  }>({ pending: false, error: null });

  const handleMarkAll = useCallback(async () => {
    if (markAllState.pending) return;
    setMarkAllState({ pending: true, error: null });
    try {
      await markAllNotificationsRead();

      const qc = getQueryClient();
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["notifications", "list"] }),
        qc.invalidateQueries({
          queryKey: NOTIFICATION_CACHE_KEYS.unreadCount(),
        }),
      ]);
      setMarkAllState({ pending: false, error: null });
    } catch (cause: unknown) {
      setMarkAllState({ pending: false, error: coerceToApiError(cause) });
    }
  }, [markAllState.pending]);

  const handleDeleteAll = useCallback(async () => {
    if (deleteAllState.pending) return;
    setDeleteAllState({ pending: true, error: null });
    try {
      await deleteAllNotifications();

      const qc = getQueryClient();
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["notifications", "list"] }),
        qc.invalidateQueries({
          queryKey: NOTIFICATION_CACHE_KEYS.unreadCount(),
        }),
      ]);
      setDeleteAllState({ pending: false, error: null });
    } catch (cause: unknown) {
      setDeleteAllState({ pending: false, error: coerceToApiError(cause) });
    }
  }, [deleteAllState.pending]);

  const headerSubtitle = useMemo(() => {
    if (isLoading) return "Loading…";
    if (error) return "Connection issue";
    if (items.length === 0) return "You're all caught up";
    return `${items.length} notification${items.length === 1 ? "" : "s"}`;
  }, [isLoading, error, items.length]);

  const hasUnread = useMemo(() => items.some((n) => !n.isRead), [items]);

  return (
    <DropdownMenuContent
      align="end"
      className="w-[calc(100vw-2rem)] sm:w-96 p-0 max-w-md overflow-hidden rounded-2xl border-2 border-border bg-card brutal-shadow-lg"
      sideOffset={8}
      data-testid="notification-popover"
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b-2 border-border bg-accent/70">
        <div className="flex flex-col">
          <DropdownMenuLabel className="p-0 font-display text-lg font-extrabold tracking-tight text-foreground">
            Notifications
          </DropdownMenuLabel>
          <span className="text-xs font-mono font-bold text-muted-foreground">
            {headerSubtitle}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {hasUnread && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-full bg-card px-2.5 text-xs font-bold text-foreground hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                void handleMarkAll();
              }}
              disabled={markAllState.pending || isLoading}
              aria-label="Mark all as read"
            >
              {markAllState.pending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Check className="h-3 w-3 sm:mr-1" />
              )}
              <span className="hidden xs:inline sm:inline">Mark all read</span>
              <span className="inline xs:hidden sm:hidden">Mark read</span>
            </Button>
          )}
          {items.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-full bg-card px-2.5 text-xs font-bold text-foreground hover:bg-destructive hover:text-destructive-foreground"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                void handleDeleteAll();
              }}
              disabled={deleteAllState.pending || isLoading}
              aria-label="Delete all notifications"
              data-testid="notification-popover-delete-all"
            >
              {deleteAllState.pending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Trash2 className="h-3 w-3 sm:mr-1" />
              )}
              <span className="hidden xs:inline sm:inline">Clear all</span>
              <span className="inline xs:hidden sm:hidden">Clear</span>
            </Button>
          )}
        </div>
      </div>

      <ScrollArea className="h-[60vh] sm:h-100 max-h-125">
        <DropdownMenuGroup>
          {isLoading ? (
            <NotificationListSkeleton count={5} />
          ) : error ? (
            <NotificationErrorState
              error={error}
              onRetry={() => void refresh()}
              className="h-[60vh] sm:h-100"
            />
          ) : items.length === 0 ? (
            <NotificationEmptyState
              variant="unread"
              className="h-[60vh] sm:h-100"
            />
          ) : (
            <>
              {items.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onNavigated={onClose}
                />
              ))}
              {hasMore && (
                <div className="px-3 sm:px-4 py-2 border-b border-gray-100 dark:border-slate-800 last:border-b-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-xs text-blue-500 hover:text-blue-600 dark:text-blue-400"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      loadMore();
                    }}
                  >
                    Load more
                  </Button>
                </div>
              )}
            </>
          )}
        </DropdownMenuGroup>
      </ScrollArea>

      <DropdownMenuSeparator className="m-0 h-0.5 bg-border" />
      <div className="flex items-center justify-end bg-background px-4 py-2.5">
        <Link
          href="/notifications"
          className="inline-flex items-center gap-1 rounded-full border-2 border-border bg-card px-3.5 py-1 text-xs font-bold text-foreground brutal-shadow-xs transition-colors hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
        >
          View all
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </DropdownMenuContent>
  );
}
