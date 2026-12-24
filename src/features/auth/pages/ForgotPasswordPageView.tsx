"use client";

import { Suspense } from "react";

import { AuthCardSkeleton } from "@/features/auth/components/auth-card-layout";
import { RecoveryEmailView } from "@/features/auth/components/recovery-email-view";
import { useForgotPassword } from "@/features/auth/forms/use-forgot-password";

const TEST_IDS = {
  page: "forgot-password-page",
  help: "forgot-help",
  form: "forgot-form",
  submit: "forgot-submit",
  acknowledgementBody: "forgot-acknowledgement-body",
  cooldown: "forgot-cooldown",
  error: "forgot-error",
} as const;

function ForgotPasswordInner() {
  const { state, cooldownRemainingMs, start } = useForgotPassword();

  const isPending = state.status === "pending";
  const isCooldown = state.status === "cooldown";
  const isError = state.status === "error";

  const showAcknowledgement =
    isCooldown || (isError && state.errorKind === "acknowledgement");

  const errorCopy =
    isError && state.errorKind !== "acknowledgement"
      ? state.errorKind === "rate_limited"
        ? "Too many requests. Please wait a moment before trying again."
        : "We could not send the email. Please try again — your details are still in the form."
      : null;

  const cooldownSeconds = isCooldown
    ? Math.max(0, Math.ceil(cooldownRemainingMs / 1000))
    : 0;

  return (
    <RecoveryEmailView
      testIds={TEST_IDS}
      copy={{
        idleTitle: "Forgot password",
        idleHelp:
          "Send a password reset link to the address you used at sign-up.",
        placeholder: "Email address",
        submitLabel: "Send reset link",
        loadingLabel: "Sending…",
        acknowledgementTitle: "Check your inbox",
        acknowledgementBody:
          "If the address you entered is eligible for a new link, you will receive an email shortly. You can close this tab — the link works on this device.",
        cooldownLabel: `You can request another in ${cooldownSeconds}s.`,
      }}
      isPending={isPending}
      isCooldown={isCooldown}
      showAcknowledgement={showAcknowledgement}
      cooldownRemainingMs={cooldownRemainingMs}
      errorCopy={errorCopy}
      errorKind={state.status === "error" ? state.errorKind : "none"}
      onSubmitEmail={(email) => void start(email)}
    />
  );
}

export function ForgotPasswordPageView() {
  return (
    <Suspense
      fallback={<AuthCardSkeleton testId="forgot-password-skeleton" rows={1} />}
    >
      <ForgotPasswordInner />
    </Suspense>
  );
}
