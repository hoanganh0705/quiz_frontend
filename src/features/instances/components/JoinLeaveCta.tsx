"use client";

import { useCallback, useEffect, useRef } from "react";
import { LoaderCircle, LogIn, LogOut } from "lucide-react";

import { ApiError } from "@/lib/api";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { Button } from "@/components/ui/Button";
import { cn } from "@/shared/utils/merge-class-names";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { useInstancePermissions } from "@/features/instances/hooks/useInstancePermissions";
import { useJoinInstance } from "@/features/instances/hooks/useJoinInstance";
import { useLeaveInstance } from "@/features/instances/hooks/useLeaveInstance";
import { useInstanceSocket } from "@/features/instances/hooks/useInstanceSocket";
import { leaveInstance } from "@/features/instances/services/instances.service";
import type { InstanceLifecycleErrorCode } from "@/features/instances/types/instance.types";

import { InstanceErrorState } from "./shared";

export interface JoinLeaveCtaProps {
  instanceId: string | null;

  currentUserId?: string | null;
  className?: string;
}

const JOIN_ERROR_CODES: ReadonlySet<InstanceLifecycleErrorCode> = new Set([
  "INSTANCE_FULL",
  "INSTANCE_CLOSED",
  "INSTANCE_ALREADY_JOINED",
  "INSTANCE_FORBIDDEN",
  "INSTANCE_AUTH_REQUIRED",
  "INSTANCE_NOT_FOUND",
  "GLOBAL_FORBIDDEN",
  "GLOBAL_UNAUTHENTICATED",
]);

const LEAVE_ERROR_CODES: ReadonlySet<InstanceLifecycleErrorCode> = new Set([
  "INSTANCE_NOT_JOINED",
  "INSTANCE_CLOSED",
  "INSTANCE_FORBIDDEN",
  "INSTANCE_AUTH_REQUIRED",
  "INSTANCE_NOT_FOUND",
  "GLOBAL_FORBIDDEN",
  "GLOBAL_UNAUTHENTICATED",
]);

function pickActiveError(
  joinError: ApiError | null,
  leaveError: ApiError | null,
  joinPending: boolean,
  leavePending: boolean,
): ApiError | null {
  if (leavePending && leaveError !== null) return leaveError;
  if (joinPending && joinError !== null) return joinError;
  if (leaveError !== null) return leaveError;
  if (joinError !== null) return joinError;
  return null;
}

export function JoinLeaveCta({
  instanceId,
  currentUserId = null,
  className,
}: JoinLeaveCtaProps) {
  const toast = useToast();
  const lastJoinErrorRef = useRef<unknown>(null);
  const lastLeaveErrorRef = useRef<unknown>(null);
  const prevJoinStateRef = useRef<string>("idle");
  const prevLeaveStateRef = useRef<string>("idle");
  const auth = useAuthSession();
  const isAuthenticated = auth.isAuthenticated;

  const permissions = useInstancePermissions(instanceId, {
    ...(currentUserId !== null ? { currentUserId } : {}),
  });

  const { emitLeave } = useInstanceSocket(instanceId);
  const emitLeaveFn =
    emitLeave !== undefined && instanceId !== null ? emitLeave : null;

  const {
    join,
    state: joinState,
    error: joinError,
    reset: resetJoin,
  } = useJoinInstance(instanceId);
  const {
    leave,
    state: leaveState,
    error: leaveError,
    reset: resetLeave,
  } = useLeaveInstance(instanceId, {
    ...(emitLeaveFn !== null ? { emitLeave: emitLeaveFn } : {}),
  });

  useEffect(() => {
    if (!joinError) {
      lastJoinErrorRef.current = null;
      return;
    }
    if (lastJoinErrorRef.current === joinError) return;
    lastJoinErrorRef.current = joinError;
    pushErrorToast(toast, joinError, "Couldn't join room");
  }, [joinError, toast]);

  useEffect(() => {
    if (!leaveError) {
      lastLeaveErrorRef.current = null;
      return;
    }
    if (lastLeaveErrorRef.current === leaveError) return;
    lastLeaveErrorRef.current = leaveError;
    pushErrorToast(toast, leaveError, "Couldn't leave room");
  }, [leaveError, toast]);

  useEffect(() => {
    if (prevJoinStateRef.current !== "success" && joinState === "success") {
      toast.success("Joined match", "You're in the lobby.");
    }
    prevJoinStateRef.current = joinState;
  }, [joinState, toast]);

  useEffect(() => {
    if (prevLeaveStateRef.current !== "success" && leaveState === "success") {
      toast.info("Left room", "You have left this match.");
    }
    prevLeaveStateRef.current = leaveState;
  }, [leaveState, toast]);

  const handleSignIn = useCallback(() => {
    const returnUrl = encodeURIComponent(
      typeof window !== "undefined" ? window.location.pathname : "/",
    );
    if (typeof window !== "undefined") {
      window.location.href = `/login?returnUrl=${returnUrl}`;
    }
  }, []);

  const handleJoin = useCallback(async () => {
    resetLeave();
    await join();
  }, [join, resetLeave]);

  const handleLeave = useCallback(async () => {
    resetJoin();
    if (instanceId !== null) {
      void leaveInstance(instanceId).catch(() => undefined);
    }
    await leave();
  }, [instanceId, leave, resetJoin]);

  if (instanceId === null) return null;

  const status = permissions.isAuthenticated;

  if (permissions.canJoin !== true && permissions.canLeave !== true) {
    if (!status) {
      return null;
    }
    return null;
  }

  const joinPending = joinState === "pending";
  const leavePending = leaveState === "pending";

  const activeError = pickActiveError(
    joinError,
    leaveError,
    joinPending,
    leavePending,
  );

  if (!isAuthenticated) {
    return (
      <div
        className={cn("flex flex-col gap-3", className)}
        data-testid="join-leave-cta"
      >
        <Button
          type="button"
          variant="default"
          onClick={handleSignIn}
          className="gap-2 bg-default hover:bg-default-hover text-white"
          data-testid="sign-in-to-join-cta"
        >
          <LogIn className="h-4 w-4" aria-hidden />
          Sign in to join
        </Button>
      </div>
    );
  }

  return (
    <div
      className={cn("flex flex-col gap-3", className)}
      data-testid="join-leave-cta"
    >
      {permissions.canJoin === true && (
        <Button
          type="button"
          variant="default"
          size="lg"
          onClick={handleJoin}
          disabled={joinPending || leavePending}
          aria-busy={joinPending}
          data-testid="join-cta"
          className="h-12 w-full gap-2 text-base font-bold bg-brand hover:bg-brand-hover text-white shadow-xs active:scale-[0.99] transition-all rounded-xl"
        >
          {joinPending ? (
            <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden />
          ) : (
            <LogIn className="h-5 w-5" aria-hidden />
          )}
          {joinPending ? "Joining…" : "Join Match"}
        </Button>
      )}

      {permissions.canLeave === true && (
        <Button
          type="button"
          variant="outline"
          size="default"
          onClick={handleLeave}
          disabled={joinPending || leavePending}
          aria-busy={leavePending}
          data-testid="leave-cta"
          className="h-10 w-full gap-2 text-sm font-semibold rounded-xl text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/5 active:scale-[0.99] transition-all"
        >
          {leavePending ? (
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <LogOut className="h-4 w-4" aria-hidden />
          )}
          {leavePending ? "Leaving…" : "Leave Room"}
        </Button>
      )}

      {activeError !== null &&
        (JOIN_ERROR_CODES.has(activeError.code as InstanceLifecycleErrorCode) ||
          LEAVE_ERROR_CODES.has(
            activeError.code as InstanceLifecycleErrorCode,
          )) && (
          <div role="alert" aria-live="polite" data-testid="join-leave-error">
            <InstanceErrorCopy error={activeError} />
          </div>
        )}
    </div>
  );
}

interface InstanceErrorCopyProps {
  error: ApiError;
}

function InstanceErrorCopy({ error }: InstanceErrorCopyProps) {
  return (
    <InstanceErrorState
      error={error}
      onRetry={() => {
        // The CTA itself re-enables once the consumer resets the
        // mutation hook; here we simply re-render the typed copy.
      }}
    />
  );
}
