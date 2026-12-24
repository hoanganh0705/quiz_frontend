"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";

import { AlertCircle, Check, Loader2 } from "lucide-react";

import { getUserCopy } from "@/lib/api/error-codes";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { useNotificationPreferences } from "@/features/notifications/hooks";

import { TimeInput } from "@/components/primitives";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Switch } from "@/components/ui/Switch";

import { cn } from "@/shared/utils/merge-class-names";

import { NotificationEmptyState, NotificationErrorState } from "./shared";

import type { ReactNode } from "react";
import type { NotificationPreferences } from "@/features/notifications/types/notification.types";
import type { UpdatePreferencesDto } from "@/lib/api/generated/schemas";

type BooleanPrefKey = keyof Pick<
  NotificationPreferences,
  | "inAppEnabled"
  | "emailEnabled"
  | "pushEnabled"
  | "achievementEnabled"
  | "rankEnabled"
  | "friendEnabled"
  | "commentEnabled"
  | "summaryEnabled"
  | "marketingEnabled"
>;

interface ToggleItemConfig {
  key: BooleanPrefKey;
  title: string;
  description: string;
}

const CHANNEL_CONFIG: ReadonlyArray<ToggleItemConfig> = [
  {
    key: "inAppEnabled",
    title: "In-app notifications",
    description: "Receive notifications inside the quiz app.",
  },
  {
    key: "emailEnabled",
    title: "Email notifications",
    description: "Receive notifications by email.",
  },
  {
    key: "pushEnabled",
    title: "Push notifications",
    description: "Receive notifications on your device.",
  },
];

const CATEGORY_CONFIG: ReadonlyArray<ToggleItemConfig> = [
  {
    key: "achievementEnabled",
    title: "Achievement & badge updates",
    description:
      "When you earn a new badge, level up, or hit a streak milestone.",
  },
  {
    key: "rankEnabled",
    title: "Rank changes",
    description: "Improvements in your global rank or category rank.",
  },
  {
    key: "friendEnabled",
    title: "Friend activity",
    description: "Friend requests, accepted requests, and new followers.",
  },
  {
    key: "commentEnabled",
    title: "Comments & replies",
    description:
      "Mentions, replies to your comments, and reviews on your quizzes.",
  },
  {
    key: "summaryEnabled",
    title: "Weekly summary",
    description: "A weekly digest of your progress and recommended quizzes.",
  },
  {
    key: "marketingEnabled",
    title: "Product updates",
    description: "Occasional product news and feature announcements.",
  },
];

const QUIET_HOURS_CONFIG: ReadonlyArray<{
  key: "quietHoursStart" | "quietHoursEnd";
  title: string;
  description: string;
}> = [
  {
    key: "quietHoursStart",
    title: "Quiet hours start",
    description: "Time of day to begin quiet hours (24-hour clock).",
  },
  {
    key: "quietHoursEnd",
    title: "Quiet hours end",
    description: "Time of day to resume notifications (24-hour clock).",
  },
];

function PreferenceSection({
  title,
  description,
  emphasized = false,
  children,
}: {
  title: string;
  description: string;
  emphasized?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "bg-card text-card-foreground overflow-hidden",
        emphasized
          ? "rounded-2xl border-2 border-border brutal-shadow-md"
          : "rounded-xl border border-border shadow-xs",
      )}
    >
      <header
        className={cn(
          "px-6 py-4",
          emphasized
            ? "border-b-2 border-border bg-accent/55"
            : "border-b border-border/60",
        )}
      >
        <h3
          className={
            emphasized
              ? "font-display text-lg font-extrabold text-foreground"
              : "text-base font-semibold text-foreground"
          }
        >
          {title}
        </h3>
        <p
          className={cn(
            "text-sm mt-0.5",
            emphasized ? "text-foreground-secondary" : "text-muted-foreground",
          )}
        >
          {description}
        </p>
      </header>
      {children}
    </section>
  );
}

function PreferenceRow({
  title,
  description,
  dimmed = false,
  useLabel = false,
  children,
}: {
  title: string;
  description: string;
  dimmed?: boolean;
  useLabel?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 px-6 py-3.5 border-b border-border/60 last:border-b-0",
        dimmed && "opacity-60",
      )}
    >
      <div className="flex-1 min-w-0">
        {useLabel ? (
          <Label className="text-sm font-medium text-foreground">{title}</Label>
        ) : (
          <p className="text-sm font-medium text-foreground">{title}</p>
        )}
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
          {description}
        </p>
      </div>
      {children}
    </div>
  );
}

export interface NotificationPreferencesFormProps {
  className?: string;
  hideHeader?: boolean;
}

export function NotificationPreferencesForm({
  className,
  hideHeader = false,
}: NotificationPreferencesFormProps) {
  const toast = useToast();
  const lastUpdateErrorRef = useRef<unknown>(null);
  const {
    preferences,
    isLoading,
    error,
    isUpdating,
    isUpdated,
    updateError,
    update,
    reset,
  } = useNotificationPreferences();

  useEffect(() => {
    if (!updateError) {
      lastUpdateErrorRef.current = null;
      return;
    }
    if (lastUpdateErrorRef.current === updateError) return;
    lastUpdateErrorRef.current = updateError;
    pushErrorToast(
      toast,
      updateError,
      "Couldn't save notification preferences",
    );
  }, [updateError, toast]);

  const local = preferences ?? null;
  const [showSuccess, setShowSuccess] = useReducer(
    (_: boolean, next: boolean) => next,
    false,
  );

  useEffect(() => {
    if (!isUpdated) return;
    setShowSuccess(true);
    toast.success(
      "Preferences saved",
      "Your notification preferences have been updated.",
    );
    const t = setTimeout(() => {
      setShowSuccess(false);
      reset();
    }, 3_000);
    return () => clearTimeout(t);
  }, [isUpdated, reset, toast]);

  const updateField = useCallback(
    <K extends keyof NotificationPreferences>(
      key: K,
      value: NotificationPreferences[K],
    ) => {
      void update({ [key]: value } as unknown as UpdatePreferencesDto);
    },
    [update],
  );

  const channelsEnabled = useMemo(
    () =>
      Boolean(local?.inAppEnabled || local?.emailEnabled || local?.pushEnabled),
    [local],
  );

  const errorCopy = useMemo(() => {
    if (!updateError) return null;
    const copy = getUserCopy(updateError.code);
    return {
      title: copy?.title ?? "Update failed",
      body:
        copy?.body ??
        "Could not update your notification preferences. Please try again.",
    };
  }, [updateError]);

  if (isLoading && !local) {
    return (
      <div
        className={cn(
          "rounded-lg border bg-card text-card-foreground p-4 space-y-3 animate-pulse",
          className,
        )}
        data-testid="notification-preferences-form-skeleton"
      >
        <div className="h-5 w-40 bg-muted rounded" />
        <div className="h-3 w-full bg-muted rounded" />
        <div className="h-3 w-3/4 bg-muted rounded" />
        <div className="h-3 w-1/2 bg-muted rounded" />
      </div>
    );
  }

  if (error && !local) {
    return (
      <div className={className}>
        <NotificationErrorState error={error} onRetry={() => void reset()} />
      </div>
    );
  }

  if (!local) {
    return (
      <div className={className}>
        <NotificationEmptyState variant="preferences" />
      </div>
    );
  }

  const rankThreshold = local.rankImprovementThreshold ?? 1;

  return (
    <div
      className={cn("space-y-6", className)}
      data-testid="notification-preferences-form"
    >
      {!hideHeader && (
        <header className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Notification preferences
          </h2>
          <p className="text-sm text-muted-foreground">
            Choose how and when you&apos;d like to be notified.
          </p>
        </header>
      )}

      {error && (
        <NotificationErrorState error={error} onRetry={() => void reset()} />
      )}

      {updateError && errorCopy && (
        <div
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3"
          role="alert"
          data-testid="notification-preferences-update-error"
        >
          <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-destructive">
              {errorCopy.title}
            </p>
            <p className="text-xs text-destructive/90 mt-0.5">
              {errorCopy.body}
            </p>
          </div>
        </div>
      )}

      {showSuccess && !updateError && (
        <div
          className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5"
          role="status"
          data-testid="notification-preferences-update-success"
        >
          <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
            Saved
          </p>
        </div>
      )}

      <PreferenceSection
        title="Channels"
        description="Choose how you'd like to receive notifications."
        emphasized
      >
        {CHANNEL_CONFIG.map(({ key, title, description }) => {
          const checked = Boolean(local[key]);
          const disabled = !channelsEnabled && !checked;
          return (
            <PreferenceRow
              key={key}
              title={title}
              description={description}
              dimmed={disabled}
            >
              <Switch
                checked={checked}
                disabled={disabled || isUpdating}
                onCheckedChange={(value) => updateField(key, value)}
                aria-label={title}
              />
            </PreferenceRow>
          );
        })}
      </PreferenceSection>

      <PreferenceSection
        title="Categories"
        description="Pick which notification types you'd like to receive."
      >
        {CATEGORY_CONFIG.map(({ key, title, description }) => (
          <PreferenceRow
            key={key}
            title={title}
            description={description}
            dimmed={!channelsEnabled}
          >
            <Switch
              checked={Boolean(local[key])}
              disabled={!channelsEnabled || isUpdating}
              onCheckedChange={(value) => updateField(key, value)}
              aria-label={title}
            />
          </PreferenceRow>
        ))}
      </PreferenceSection>

      <PreferenceSection
        title="Rank improvement threshold"
        description="Notify me when my rank improves by at least this many positions."
      >
        <PreferenceRow
          title="Positions"
          description="Default: 1 position. Higher values mean fewer notifications."
          useLabel
        >
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            value={rankThreshold}
            disabled={!channelsEnabled || !local.rankEnabled || isUpdating}
            onChange={(e) => {
              const next = Number.parseInt(e.target.value, 10);
              updateField(
                "rankImprovementThreshold",
                Number.isFinite(next) ? next : rankThreshold,
              );
            }}
            className="w-20 sm:w-24 font-mono tabular-nums"
            aria-label="Positions"
          />
        </PreferenceRow>
      </PreferenceSection>

      <PreferenceSection
        title="Quiet hours"
        description="Pause notifications during the selected hours."
      >
        {QUIET_HOURS_CONFIG.map(({ key, title, description }) => (
          <PreferenceRow
            key={key}
            title={title}
            description={description}
            useLabel
          >
            <TimeInput
              value={typeof local[key] === "string" ? local[key] : ""}
              disabled={!channelsEnabled || isUpdating}
              onChange={(value) => updateField(key, value)}
              ariaLabel={title}
              className="w-32 sm:w-36"
            />
          </PreferenceRow>
        ))}
      </PreferenceSection>

      {isUpdating && (
        <div
          className="flex items-center gap-2 text-xs text-muted-foreground"
          role="status"
          data-testid="notification-preferences-pending"
        >
          <Loader2 className="h-3 w-3 animate-spin" />
          Saving your preferences…
        </div>
      )}
    </div>
  );
}
