"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Inbox, Loader2 } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import {
  AuditActionShell,
  type AuditActionBreadcrumb,
} from "@/features/admin/components/AuditActionShell";
import { RequestIdBanner } from "@/features/admin/components/RequestIdBanner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/AlertDialog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

import type { ApiError } from "@/lib/api/core/ApiError";

interface ScrollSnapshot {
  top: number;
  height: number;
}

export function useScrollPreserveBoundary(
  scrollRef: React.RefObject<HTMLElement | null>,
  dependencies: ReadonlyArray<unknown>,
): void {
  const captured = useRef<ScrollSnapshot | null>(null);

  useEffect(() => {
    const node = scrollRef.current;
    if (node === null) return;
    const target = captured.current;
    if (target !== null) {
      node.scrollTop = target.top;
      captured.current = null;
    }

    queueMicrotask(() => {
      captured.current = {
        top: node.scrollTop,
        height: node.scrollHeight,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
}

export type ModerationActionOutcome =
  | "forbidden"
  | "not-found"
  | "already-resolved"
  | "reverted"
  | "success"
  | null;

export interface ModerationOutcomeNoticeProps {
  outcome: ModerationActionOutcome;
  error: ApiError | null;
  testId: string;
  entityLabel: "comment" | "review";
}

export function ModerationOutcomeNotice({
  outcome,
  error,
  testId,
  entityLabel,
}: ModerationOutcomeNoticeProps): React.ReactElement | null {
  if (outcome === null || outcome === "success") return null;

  let title: string;
  let description: string;
  if (outcome === "forbidden") {
    title = "Permission denied";
    description =
      "Your account no longer has permission to perform this action. The status was not changed.";
  } else if (outcome === "not-found") {
    title = "Report no longer exists";
    description = `Another moderator already resolved this report, or the ${entityLabel} was deleted. The queue has been refreshed.`;
  } else if (outcome === "already-resolved") {
    title = "Report already handled";
    description =
      "Another moderator already resolved this report. The queue has been refreshed.";
  } else {
    title = "Could not save the action";
    description =
      "The moderation request failed. The status was not changed. Copy the request ID and retry.";
  }

  return (
    <div
      role="alert"
      className="rounded-lg border border-destructive/30 bg-destructive/10 dark:bg-destructive/15 px-3.5 py-2.5 text-xs text-foreground"
      data-testid={testId}
    >
      <p className="font-semibold text-destructive">{title}</p>
      <p className="mt-1 text-foreground/85 leading-relaxed">{description}</p>
      <RequestIdBanner error={error} />
    </div>
  );
}

export interface ModerationTypedConfirmFieldProps {
  id: string;
  confirmString: string;
  value: string;
  onChange: (value: string) => void;
  containerTestId: string;
  inputTestId: string;
}

export function ModerationTypedConfirmField({
  id,
  confirmString,
  value,
  onChange,
  containerTestId,
  inputTestId,
}: ModerationTypedConfirmFieldProps): React.ReactElement {
  return (
    <div className="space-y-2" data-testid={containerTestId}>
      <Label htmlFor={id}>
        Type <span className="font-mono">{confirmString}</span> to confirm
      </Label>
      <Input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={confirmString}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        data-testid={inputTestId}
      />
    </div>
  );
}

export interface ModerationLoadMoreButtonProps {
  isLoadingMore: boolean;
  onLoadMore: () => void;
  containerTestId: string;
  buttonTestId: string;
  className?: string;
}

export function ModerationLoadMoreButton({
  isLoadingMore,
  onLoadMore,
  containerTestId,
  buttonTestId,
  className,
}: ModerationLoadMoreButtonProps): React.ReactElement {
  return (
    <div
      className={className ?? "mt-3 flex items-center justify-center"}
      data-testid={containerTestId}
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onLoadMore}
        disabled={isLoadingMore}
        data-testid={buttonTestId}
        className="gap-2"
      >
        {isLoadingMore ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>Loading…</span>
          </>
        ) : (
          <>
            <Inbox className="size-4" aria-hidden="true" />
            <span>Load more</span>
          </>
        )}
      </Button>
    </div>
  );
}

export interface ModerationActionConfirmDialogProps {
  open: boolean;
  reportId: string;
  testIdPrefix: string;
  entityLabel: "comment" | "review";
  title: string;
  description: string;
  summary: React.ReactNode;
  requiresTypedConfirm: boolean;
  confirmString: string | null;
  isDestructive: boolean;
  isPending: boolean;
  outcomeKind: ModerationActionOutcome;
  outcomeError: ApiError | null;
  breadcrumbAction: string;
  beforeSnapshot: unknown;
  mutate: () => Promise<unknown>;
  successToastBody: string;
  errorToastTitle: string;
  onClose: () => void;
}

export function ModerationActionConfirmDialog({
  open,
  reportId,
  testIdPrefix,
  entityLabel,
  title,
  description,
  summary,
  requiresTypedConfirm,
  confirmString,
  isDestructive,
  isPending,
  outcomeKind,
  outcomeError,
  breadcrumbAction,
  beforeSnapshot,
  mutate,
  successToastBody,
  errorToastTitle,
  onClose,
}: ModerationActionConfirmDialogProps): React.ReactElement {
  const toast = useToast();
  const lastToastedErrorRef = useRef<unknown>(null);
  const [typedInput, setTypedInput] = useState("");

  useEffect(() => {
    if (!outcomeError) {
      lastToastedErrorRef.current = null;
      return;
    }
    if (lastToastedErrorRef.current === outcomeError) return;
    lastToastedErrorRef.current = outcomeError;
    pushErrorToast(toast, outcomeError, errorToastTitle);
  }, [errorToastTitle, outcomeError, toast]);

  const matchesTypedConfirm = !requiresTypedConfirm
    ? true
    : confirmString !== null && typedInput === confirmString;

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) {
        setTypedInput("");
        onClose();
      }
    },
    [onClose],
  );

  const handleShellBreadcrumb = useCallback(
    (breadcrumb: AuditActionBreadcrumb) => {
      if (breadcrumb.status === "success") {
        toast.success("Report resolved", successToastBody);
        setTypedInput("");
        onClose();
      }
    },
    [onClose, successToastBody, toast],
  );

  const hasFailure =
    outcomeKind === "forbidden" ||
    outcomeKind === "not-found" ||
    outcomeKind === "already-resolved" ||
    outcomeKind === "reverted";
  const confirmDisabled = isPending || !matchesTypedConfirm;

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent data-testid={`${testIdPrefix}-dialog-${reportId}`}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>

        <div
          className="rounded-lg border border-border bg-muted/35 px-3.5 py-2.5 text-xs text-foreground space-y-1"
          data-testid={`${testIdPrefix}-summary-${reportId}`}
        >
          {summary}
        </div>

        {requiresTypedConfirm && confirmString !== null ? (
          <ModerationTypedConfirmField
            id={`typed-confirm-${reportId}`}
            confirmString={confirmString}
            value={typedInput}
            onChange={setTypedInput}
            containerTestId={`${testIdPrefix}-typed-${reportId}`}
            inputTestId={`${testIdPrefix}-typed-input-${reportId}`}
          />
        ) : null}

        {hasFailure && outcomeError !== null ? (
          <ModerationOutcomeNotice
            outcome={outcomeKind}
            error={outcomeError}
            testId={`${testIdPrefix}-outcome-${reportId}`}
            entityLabel={entityLabel}
          />
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel
            disabled={isPending}
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </AlertDialogCancel>
          <AuditActionShell
            action={breadcrumbAction}
            before={beforeSnapshot}
            redactFields={["reporterId", "details"]}
            mutate={mutate}
            onBreadcrumb={handleShellBreadcrumb}
          >
            {(shell) => (
              <Button
                type="button"
                variant={isDestructive ? "destructive" : "default"}
                disabled={confirmDisabled || shell.isPending}
                onClick={shell.retry}
                data-testid={`${testIdPrefix}-action-${reportId}`}
                className="gap-2"
              >
                {isPending || shell.isPending ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Working…</span>
                  </>
                ) : (
                  title
                )}
              </Button>
            )}
          </AuditActionShell>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
