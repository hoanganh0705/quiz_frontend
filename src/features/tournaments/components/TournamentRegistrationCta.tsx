"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { Button } from "@/components/ui/Button";
import { cn } from "@/shared/utils/merge-class-names";
import { usePrefersReducedMotion } from "@/shared/hooks";

import {
  useTournamentRegistration,
  type UseTournamentRegistrationResult,
} from "@/features/tournaments/hooks";
import { RegistrationErrorBanner } from "@/features/tournaments/components/shared/RegistrationErrorBanner";
import { WithdrawDialog } from "@/features/tournaments/components/shared/WithdrawDialog";

export interface TournamentRegistrationCtaProps {
  tournamentId: string;

  tournamentName?: string;

  isRegistrationOpen?: boolean;

  className?: string;
}

function getCtaState(params: {
  isRegistrationOpen: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  isRegistered: boolean;
  isEligible: boolean;
  registerState: UseTournamentRegistrationResult["registerState"];
  withdrawState: UseTournamentRegistrationResult["withdrawState"];
}): {
  variant: "signIn" | "register" | "withdraw" | "none";
  disabled: boolean;
  pending: boolean;
} {
  const {
    isRegistrationOpen,
    isAuthenticated,
    isLoading,
    isRegistered,
    isEligible,
    registerState,
    withdrawState,
  } = params;

  if (!isRegistrationOpen) {
    return { variant: "none", disabled: true, pending: false };
  }

  if (isLoading) {
    return { variant: "none", disabled: true, pending: false };
  }

  if (!isAuthenticated) {
    return { variant: "signIn", disabled: false, pending: false };
  }

  if (isRegistered) {
    const isPending = withdrawState === "pending";
    return { variant: "withdraw", disabled: isPending, pending: isPending };
  }

  if (!isEligible) {
    return { variant: "none", disabled: false, pending: false };
  }

  const isPending = registerState === "pending";
  return { variant: "register", disabled: isPending, pending: isPending };
}

export function TournamentRegistrationCta({
  tournamentId,
  tournamentName,
  isRegistrationOpen = true,
  className,
}: TournamentRegistrationCtaProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const toast = useToast();
  const prevRegisterStateRef = useRef<string>("idle");
  const prevWithdrawStateRef = useRef<string>("idle");
  const lastRegisterErrorRef = useRef<unknown>(null);
  const lastWithdrawErrorRef = useRef<unknown>(null);
  const { bootstrapState } = useAuthSession();
  const isAuthenticated = bootstrapState === "authenticated";

  const {
    isRegistered,
    isEligible,
    isLoading,
    register,
    withdraw,
    registerState,
    withdrawState,
    registerError,
    withdrawError,
    reset,
  } = useTournamentRegistration(tournamentId);

  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);

  useEffect(() => {
    if (
      prevRegisterStateRef.current !== "success" &&
      registerState === "success"
    ) {
      toast.success(
        "Registered for tournament",
        tournamentName
          ? `You're registered for "${tournamentName}".`
          : "You're registered for this tournament.",
      );
    }
    prevRegisterStateRef.current = registerState;
  }, [registerState, tournamentName, toast]);

  useEffect(() => {
    if (
      prevWithdrawStateRef.current !== "success" &&
      withdrawState === "success"
    ) {
      toast.info(
        "Withdrawn from tournament",
        tournamentName
          ? `You have withdrawn from "${tournamentName}".`
          : "You have withdrawn from this tournament.",
      );
    }
    prevWithdrawStateRef.current = withdrawState;
  }, [withdrawState, tournamentName, toast]);

  useEffect(() => {
    if (registerState !== "error" || !registerError) {
      lastRegisterErrorRef.current = null;
      return;
    }
    if (lastRegisterErrorRef.current === registerError) return;
    lastRegisterErrorRef.current = registerError;
    pushErrorToast(toast, registerError, "Couldn't register for tournament");
  }, [registerState, registerError, toast]);

  useEffect(() => {
    if (withdrawState !== "error" || !withdrawError) {
      lastWithdrawErrorRef.current = null;
      return;
    }
    if (lastWithdrawErrorRef.current === withdrawError) return;
    lastWithdrawErrorRef.current = withdrawError;
    pushErrorToast(toast, withdrawError, "Couldn't withdraw from tournament");
  }, [withdrawState, withdrawError, toast]);

  const ctaState = useMemo(() => {
    return getCtaState({
      isRegistrationOpen,
      isAuthenticated,
      isLoading,
      isRegistered,
      isEligible,
      registerState,
      withdrawState,
    });
  }, [
    isRegistrationOpen,
    isAuthenticated,
    isLoading,
    isRegistered,
    isEligible,
    registerState,
    withdrawState,
  ]);

  const currentError =
    registerState === "error"
      ? registerError
      : withdrawState === "error"
        ? withdrawError
        : null;

  const handleSignIn = useCallback(() => {
    const returnUrl = encodeURIComponent(window.location.pathname);
    window.location.href = `/sign-in?returnUrl=${returnUrl}`;
  }, []);

  const handleRegister = useCallback(async () => {
    await register();
  }, [register]);

  const handleWithdrawClick = useCallback(() => {
    setShowWithdrawDialog(true);
  }, []);

  const handleWithdrawConfirm = useCallback(async () => {
    setShowWithdrawDialog(false);
    await withdraw();
  }, [withdraw]);

  const handleWithdrawCancel = useCallback(() => {
    setShowWithdrawDialog(false);
  }, []);

  const handleDismissError = useCallback(() => {
    reset();
  }, [reset]);

  if (ctaState.variant === "none") {
    return null;
  }

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {/* Error banner */}
      {currentError && (
        <RegistrationErrorBanner
          error={currentError}
          onDismiss={handleDismissError}
        />
      )}

      {/* CTA button */}
      {ctaState.variant === "signIn" && (
        <Button
          variant="default"
          size="lg"
          onClick={handleSignIn}
          className="w-full"
          data-testid="tournament-cta-sign-in"
        >
          Sign in to register
        </Button>
      )}

      {ctaState.variant === "register" && (
        <Button
          variant="default"
          size="lg"
          onClick={handleRegister}
          disabled={ctaState.disabled}
          className="w-full"
          data-testid="tournament-cta-register"
        >
          {ctaState.pending ? (
            <>
              <LoaderCircle
                className={cn(
                  "h-4 w-4",
                  !prefersReducedMotion && "animate-spin",
                )}
                aria-hidden="true"
              />
              <span>Registering...</span>
              <span className="sr-only">
                Registering for {tournamentName ?? "tournament"}...
              </span>
            </>
          ) : (
            "Register"
          )}
        </Button>
      )}

      {ctaState.variant === "withdraw" && (
        <Button
          variant="outline"
          size="lg"
          onClick={handleWithdrawClick}
          disabled={ctaState.disabled}
          className="w-full border-destructive text-destructive hover:bg-destructive/10"
          data-testid="tournament-cta-withdraw"
        >
          {ctaState.pending ? (
            <>
              <LoaderCircle
                className={cn(
                  "h-4 w-4",
                  !prefersReducedMotion && "animate-spin",
                )}
                aria-hidden="true"
              />
              <span>Withdrawing...</span>
              <span className="sr-only">
                Withdrawing from {tournamentName ?? "tournament"}...
              </span>
            </>
          ) : (
            "Withdraw"
          )}
        </Button>
      )}

      {/* Withdraw confirmation dialog */}
      <WithdrawDialog
        open={showWithdrawDialog}
        tournamentName={tournamentName}
        onConfirm={handleWithdrawConfirm}
        onCancel={handleWithdrawCancel}
        loading={withdrawState === "pending"}
      />
    </div>
  );
}
