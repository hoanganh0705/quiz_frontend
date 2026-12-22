"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import { Controller, useForm } from "react-hook-form";

import { useToast } from "@/providers/ToastProvider";

import {
  AuthCardLayout,
  AuthCardSkeleton,
} from "@/features/auth/components/auth-card-layout";
import { OtpInput } from "@/features/auth/components/otp-input";
import {
  COPY_KEYS,
  resolveCooldown,
  resolveCopy,
} from "@/features/auth/copy/verify-email-copy";
import {
  verifyEmailOtpSchema,
  type VerifyEmailOtpFormValues,
} from "@/features/auth/forms/schemas/verify-email.schema";
import { useResendVerification } from "@/features/auth/forms/use-resend-verification";
import { useVerifyEmail } from "@/features/auth/forms/use-verify-email";
import {
  clearPendingVerificationEmail,
  readPendingVerificationEmail,
  savePendingVerificationEmail,
} from "@/features/auth/utils/pending-verification-email";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

import { LOGIN_ROUTE } from "@/shared/config/routes";

function VerifyEmailInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  const queryEmail = useMemo(() => searchParams.get("email") ?? "", [searchParams]);
  const [initialEmail] = useState<string>(() => {
    const fromQuery = queryEmail.trim();
    if (fromQuery) {
      savePendingVerificationEmail(fromQuery);
      return fromQuery;
    }
    return readPendingVerificationEmail();
  });

  const { state: verifyState, submit: submitOtp, reset: resetVerify } = useVerifyEmail();
  const { state: resendState, start: startResend } = useResendVerification();

  const lastVerifyErrorRef = useRef<string | null>(null);
  const lastResendEventRef = useRef<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<VerifyEmailOtpFormValues>({
    resolver: zodResolver(verifyEmailOtpSchema),
    defaultValues: {
      email: initialEmail,
      otp: "",
    },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const emailValue = watch("email");
  const otpValue = watch("otp");

  const isPending = verifyState.status === "pending";
  const isSuccess = verifyState.status === "done";
  const isMaxAttempts =
    verifyState.status === "error" && verifyState.errorKind === "max_attempts";
  const isExpired =
    verifyState.status === "error" && verifyState.errorKind === "expired_otp";

  const isResendPending = resendState.status === "pending";
  const isResendCooldown = resendState.status === "cooldown";
  const cooldownSeconds = isResendCooldown
    ? Math.ceil(resendState.cooldownRemainingMs / 1000)
    : 0;

  useEffect(() => {
    if (verifyState.status !== "done") return;
    clearPendingVerificationEmail();
    toast.success(
      resolveCopy(COPY_KEYS.verify.acknowledgement.title),
      resolveCopy(COPY_KEYS.verify.acknowledgement.body),
    );
  }, [verifyState.status, toast]);

  useEffect(() => {
    if (verifyState.status !== "error") {
      lastVerifyErrorRef.current = null;
      return;
    }
    const key = verifyState.errorKind;
    if (lastVerifyErrorRef.current === key) return;
    lastVerifyErrorRef.current = key;

    const message = resolveCopy(COPY_KEYS.verify.error[key]);
    if (key === "rate_limited") {
      toast.warning("Too many attempts", message);
    } else {
      toast.error("Verification failed", message);
    }
  }, [verifyState, toast]);

  useEffect(() => {
    if (resendState.status === "cooldown") {
      if (lastResendEventRef.current !== "cooldown") {
        lastResendEventRef.current = "cooldown";
        toast.info(
          resolveCopy(COPY_KEYS.resend.acknowledgement.title),
          resolveCopy(COPY_KEYS.resend.acknowledgement.body),
        );
      }
      return;
    }
    if (resendState.status === "error") {
      const key = `error:${resendState.errorKind}`;
      if (lastResendEventRef.current !== key) {
        lastResendEventRef.current = key;
        const message = resolveCopy(COPY_KEYS.resend.error[resendState.errorKind]);
        if (resendState.errorKind === "rate_limited") {
          toast.warning("Too many requests", message);
        } else {
          toast.error("Could not resend code", message);
        }
      }
      return;
    }
    lastResendEventRef.current = null;
  }, [resendState, toast]);

  const onSubmit = (values: VerifyEmailOtpFormValues) => {
    savePendingVerificationEmail(values.email);
    void submitOtp({ email: values.email, otp: values.otp });
  };

  const handleResend = () => {
    const trimmedEmail = (emailValue ?? "").trim();
    if (!trimmedEmail || isResendPending || isResendCooldown) {
      return;
    }
    savePendingVerificationEmail(trimmedEmail);
    resetVerify();
    setValue("otp", "");
    void startResend({ email: trimmedEmail });
  };

  if (isSuccess) {
    return (
      <AuthCardLayout testId="verify-email-page">
        <div className="space-y-3 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted/60">
            <CheckCircle2
              className="h-6 w-6 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            {resolveCopy(COPY_KEYS.verify.acknowledgement.title)}
          </h1>
          <p
            className="text-sm text-muted-foreground leading-relaxed"
            data-testid="verify-acknowledgement-body"
          >
            {resolveCopy(COPY_KEYS.verify.acknowledgement.body)}
          </p>
        </div>

        <Button
          type="button"
          size="lg"
          className="w-full font-semibold"
          data-testid="verify-login-link"
          onClick={() => router.push(LOGIN_ROUTE)}
        >
          {resolveCopy(COPY_KEYS.verify.acknowledgement.loginLabel)}
        </Button>
      </AuthCardLayout>
    );
  }

  const verifyErrorCopy =
    verifyState.status === "error"
      ? resolveCopy(COPY_KEYS.verify.error[verifyState.errorKind])
      : null;

  const canSubmit =
    !isPending &&
    !isMaxAttempts &&
    !isExpired &&
    (emailValue ?? "").trim().length > 0 &&
    /^\d{6}$/.test(otpValue ?? "");

  return (
    <AuthCardLayout testId="verify-email-page">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted/60">
          <Mail className="h-6 w-6 text-primary" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">
          {resolveCopy(COPY_KEYS.verify.idle.title)}
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {resolveCopy(COPY_KEYS.verify.idle.body)}
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
        data-testid="verify-email-form"
      >
        <div className="space-y-2">
          <Label htmlFor="verify-email-input">
            {resolveCopy(COPY_KEYS.verify.idle.emailLabel)}
          </Label>
          <Input
            id="verify-email-input"
            type="email"
            autoComplete="email"
            placeholder={resolveCopy(COPY_KEYS.verify.idle.emailPlaceholder)}
            disabled={isPending}
            aria-invalid={!!errors.email}
            data-testid="verify-email-input"
            {...register("email", {
              onChange: () => {
                if (verifyState.status === "error") resetVerify();
              },
            })}
          />
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="verify-otp-0"
            className="block text-center text-sm font-medium"
          >
            {resolveCopy(COPY_KEYS.verify.idle.codeLabel)}
          </Label>
          <Controller
            name="otp"
            control={control}
            render={({ field }) => (
              <OtpInput
                value={field.value}
                onChange={(next) => {
                  if (verifyState.status === "error") resetVerify();
                  field.onChange(next);
                }}
                disabled={isPending || isMaxAttempts}
                hasError={!!errors.otp || verifyState.status === "error"}
                ariaDescribedBy={
                  verifyErrorCopy ? "verify-email-status-error" : undefined
                }
              />
            )}
          />
          {errors.otp && (
            <p className="text-center text-xs text-destructive">
              {errors.otp.message}
            </p>
          )}
        </div>

        {verifyErrorCopy && (
          <p
            id="verify-email-status-error"
            role="alert"
            className="text-center text-xs text-destructive"
            data-testid="verify-error"
            data-error-kind={
              verifyState.status === "error" ? verifyState.errorKind : "none"
            }
          >
            {verifyErrorCopy}
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={!canSubmit}
          className="w-full font-semibold"
          data-testid="verify-submit"
        >
          {isPending ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {resolveCopy(COPY_KEYS.verify.loading.body)}
            </span>
          ) : (
            resolveCopy(COPY_KEYS.verify.idle.submitLabel)
          )}
        </Button>
      </form>

      <div className="space-y-2 border-t border-border pt-4 text-center">
        <p className="text-xs text-muted-foreground">
          {resolveCopy(COPY_KEYS.resend.idle.help)}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={
            isResendPending ||
            isResendCooldown ||
            (emailValue ?? "").trim().length === 0
          }
          onClick={handleResend}
          data-testid="resend-otp-button"
        >
          {isResendPending
            ? resolveCopy(COPY_KEYS.resend.loading)
            : isResendCooldown
              ? resolveCooldown(cooldownSeconds)
              : resolveCopy(COPY_KEYS.resend.idle.buttonLabel)}
        </Button>
        {isResendCooldown && (
          <p
            className="text-xs font-mono tabular-nums text-muted-foreground"
            data-testid="resend-cooldown"
          >
            {resolveCooldown(cooldownSeconds)}
          </p>
        )}
      </div>

      <div className="text-center">
        <Link
          href={LOGIN_ROUTE}
          className="text-xs font-medium text-muted-foreground underline hover:text-foreground"
          data-testid="verify-back-to-login"
        >
          Back to sign in
        </Link>
      </div>
    </AuthCardLayout>
  );
}

export function VerifyEmailPageView() {
  return (
    <Suspense
      fallback={<AuthCardSkeleton testId="verify-email-skeleton" rows={2} />}
    >
      <VerifyEmailInner />
    </Suspense>
  );
}
