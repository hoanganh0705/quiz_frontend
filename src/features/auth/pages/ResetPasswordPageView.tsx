"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useToast } from "@/providers/ToastProvider";

import {
  AuthCardLayout,
  AuthCardSkeleton,
} from "@/features/auth/components/auth-card-layout";
import { PasswordInput } from "@/features/auth/components/password-input";
import {
  resetPasswordSchema,
  tokenResetSchema,
  toResetPasswordDto,
} from "@/features/auth/forms/schemas/reset-password.schema";
import { useResetPassword } from "@/features/auth/forms/use-reset-password";

import { Button } from "@/components/ui/Button";

import { LOGIN_ROUTE } from "@/shared/config/routes";

import type { ResetPasswordFormValues } from "@/features/auth/forms/schemas/reset-password.schema";

const INVALID_LINK_TITLE = "This link is no longer valid";
const INVALID_LINK_BODY =
  "Password reset links are single-use. If the link you opened is no longer recognised, you can request a new one below — the result above does not reveal which case applies.";
const SUCCESS_TITLE = "Your password is updated";
const SUCCESS_BODY =
  "If the link you opened was recognised, your password is now updated. We are signing you out and taking you to the sign-in page.";

function isWellFormedResetToken(token: string | null): boolean {
  if (!token) return false;
  return tokenResetSchema.safeParse(token).success;
}

function ResetPasswordInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const lastToastedErrorRef = useRef<string | null>(null);
  const tokenFromUrl = useMemo(() => searchParams.get("token"), [searchParams]);

  const tokenIsValid = useMemo(
    () => isWellFormedResetToken(tokenFromUrl),
    [tokenFromUrl],
  );

  const { state, run } = useResetPassword();

  const isPending = state.status === "pending";
  const isError = state.status === "error";
  const isSuccess = state.status === "success";
  const isInvalidLink =
    !tokenIsValid || (isError && state.errorKind === "invalid_link");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token: tokenFromUrl ?? "",
      newPassword: "",
      newPasswordConfirmation: "",
    },
  });

  useEffect(() => {
    if (state.status === "success") {
      toast.success(SUCCESS_TITLE, SUCCESS_BODY);
      router.replace(state.nextRoute);
    }
  }, [state, router, toast]);

  useEffect(() => {
    if (state.status !== "error") {
      lastToastedErrorRef.current = null;
      return;
    }
    if (lastToastedErrorRef.current === state.errorKind) return;
    lastToastedErrorRef.current = state.errorKind;

    if (state.errorKind === "rate_limited") {
      toast.warning(
        "Too many attempts",
        "Too many requests. Please wait a moment before trying again.",
      );
    } else if (state.errorKind === "invalid_link") {
      toast.error(INVALID_LINK_TITLE, INVALID_LINK_BODY);
    } else if (state.errorKind === "validation") {
      toast.error(
        "Invalid password",
        "Please check the new password and try again. The form values are still in place.",
      );
    } else {
      toast.error(
        "Couldn't update password",
        "We could not update your password. Please try again — your details are still in the form.",
      );
    }
  }, [state, toast]);

  return (
    <AuthCardLayout testId="reset-password-page">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-foreground">
          {isSuccess
            ? SUCCESS_TITLE
            : isPending
              ? "Updating your password"
              : isInvalidLink
                ? INVALID_LINK_TITLE
                : "Reset your password"}
        </h1>
        <p className="text-sm text-muted-foreground" data-testid="reset-help">
          {isSuccess
            ? SUCCESS_BODY
            : isPending
              ? "Hang tight while we update your password. You can close this tab — the reset works once."
              : isInvalidLink
                ? INVALID_LINK_BODY
                : "Enter the new password for your account."}
        </p>
      </div>

      {isInvalidLink && (
        <div
          className="rounded-md border border-border bg-muted/40 p-4 text-sm"
          data-testid="reset-invalid-body"
          data-token-present={tokenFromUrl ? "true" : "false"}
          data-token-valid={tokenIsValid ? "true" : "false"}
        >
          <p className="text-sm text-muted-foreground">{INVALID_LINK_BODY}</p>
        </div>
      )}

      {!isInvalidLink && !isSuccess && (
        <form
          onSubmit={handleSubmit(async (values) => {
            const dto = toResetPasswordDto(values);
            await run(dto);
          })}
          className="space-y-4"
          data-testid="reset-form"
        >
          <input type="hidden" {...register("token")} />

          <div className="space-y-2">
            <label
              htmlFor="newPassword"
              className="text-sm font-medium text-foreground"
            >
              New password
            </label>
            <PasswordInput
              id="newPassword"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              {...register("newPassword")}
              aria-invalid={!!errors.newPassword}
              disabled={isPending}
            />
            {errors.newPassword && (
              <p className="text-xs text-destructive">
                {errors.newPassword.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="newPasswordConfirmation"
              className="text-sm font-medium text-foreground"
            >
              Confirm new password
            </label>
            <PasswordInput
              id="newPasswordConfirmation"
              placeholder="Re-enter your new password"
              autoComplete="new-password"
              {...register("newPasswordConfirmation")}
              aria-invalid={!!errors.newPasswordConfirmation}
              disabled={isPending}
            />
            {errors.newPasswordConfirmation && (
              <p className="text-xs text-destructive">
                {errors.newPasswordConfirmation.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isPending}
            className="w-full"
            data-testid="reset-submit"
          >
            {isPending ? "Updating your password" : "Update password"}
          </Button>
        </form>
      )}

      {isSuccess && (
        <p
          className="text-xs text-muted-foreground"
          data-testid="reset-success-body"
        >
          {SUCCESS_BODY}
        </p>
      )}

      {isError && state.errorKind !== "invalid_link" && (
        <p
          className="text-xs text-destructive"
          data-testid="reset-error"
          data-error-kind={state.errorKind}
        >
          {state.errorKind === "validation"
            ? "Please check the new password and try again. The form values are still in place."
            : state.errorKind === "rate_limited"
              ? "Too many requests. Please wait a moment before trying again."
              : "We could not update your password. Please try again — your details are still in the form."}
        </p>
      )}

      <div className="flex flex-col gap-2 text-sm">
        <Button asChild variant="outline">
          <Link href="/forgot-password">Request a new reset link</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href={LOGIN_ROUTE}>Sign in</Link>
        </Button>
      </div>
    </AuthCardLayout>
  );
}

export function ResetPasswordPageView() {
  return (
    <Suspense
      fallback={<AuthCardSkeleton testId="reset-password-skeleton" rows={3} />}
    >
      <ResetPasswordInner />
    </Suspense>
  );
}
