"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { useToast } from "@/providers/ToastProvider";

import { AuthSplitLayout } from "@/features/auth/components/auth-split-layout";
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";
import { LoginSkeleton } from "@/features/auth/components/login-skeleton";
import { PasswordInput } from "@/features/auth/components/password-input";
import { loginSchema } from "@/features/auth/forms/schemas/login.schema";
import { useGoogleLogin } from "@/features/auth/forms/use-google-login";
import { useLogin } from "@/features/auth/forms/use-login";
import { LegalDocumentModal } from "@/features/legal";
import { useFetchCurrentUser } from "@/features/users/store/user-store";

import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

import { resolveSafeRedirectPath } from "@/shared/config/routes";

import type { GoogleLoginErrorKind } from "@/features/auth/errors/auth-errors";
import type { LoginFormValues } from "@/features/auth/forms/schemas/login.schema";
import type { LegalDocumentId } from "@/features/legal";

function getOAuthErrorCopy(errorKind: GoogleLoginErrorKind): {
  title: string;
  body: string;
} {
  switch (errorKind) {
    case "invalid_token":
      return {
        title: "Sign-in session expired",
        body: "Your Google sign-in session expired. Please try again.",
      };
    case "account_conflict":
      return {
        title: "Account already exists",
        body: "An account with this email already exists. Try signing in with your password instead.",
      };
    case "linking_required":
      return {
        title: "Account linking required",
        body: "This Google account needs to be linked to an existing account first. Please sign in with your password.",
      };
    case "retryable":
    default:
      return {
        title: "Unable to sign in with Google",
        body: "Something went wrong. Please try again in a moment.",
      };
  }
}

function getCredentialErrorCopy(
  errorKind: "invalid_credentials" | "rate_limited" | "validation" | "server",
): { title: string; body: string } {
  switch (errorKind) {
    case "invalid_credentials":
      return {
        title: "Incorrect email or password",
        body: "Please double-check your email and password, then try again.",
      };
    case "rate_limited":
      return {
        title: "Too many attempts",
        body: "Please wait a moment before trying again.",
      };
    case "server":
    case "validation":
    default:
      return {
        title: "Unable to sign in",
        body: "Something went wrong on our end. Please try again in a moment.",
      };
  }
}

function RenderOAuthError({ errorKind }: { errorKind: GoogleLoginErrorKind }) {
  const copy = getOAuthErrorCopy(errorKind);
  return (
    <>
      <p className="font-medium">{copy.title}</p>
      <p className="mt-1 opacity-80">{copy.body}</p>
    </>
  );
}

function RenderCredentialError({
  errorKind,
}: {
  errorKind: "invalid_credentials" | "rate_limited" | "validation" | "server";
}) {
  const copy = getCredentialErrorCopy(errorKind);
  return (
    <>
      <p className="font-medium">{copy.title}</p>
      <p className="mt-1 opacity-80">{copy.body}</p>
    </>
  );
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const fetchCurrentUser = useFetchCurrentUser();
  const { state, start, reset } = useLogin();
  const [legalDoc, setLegalDoc] = useState<LegalDocumentId | null>(null);
  const {
    state: googleState,
    isAvailable,
    submitCredential: submitGoogleCredential,
    reset: resetGoogle,
  } = useGoogleLogin();

  const redirectTo = useMemo(
    () => resolveSafeRedirectPath(searchParams.get("redirect"), "/quizzes"),
    [searchParams],
  );

  const isPending = state.status === "pending";
  const isGooglePending =
    googleState.status === "provider_initializing" ||
    googleState.status === "provider_pending" ||
    googleState.status === "exchange_pending";

  const errorKind = state.status === "error" ? state.errorKind : null;
  const googleErrorKind =
    googleState.status === "error" ? googleState.errorKind : null;

  const handleGoogleCredential = async (idToken: string) => {
    if (isPending || isGooglePending) return;
    reset();
    resetGoogle();
    const result = await submitGoogleCredential(idToken);
    if (result.kind === "success") {
      await fetchCurrentUser();
      toast.success("Signed in", "Welcome back to QuizHub.");
      router.replace(redirectTo);
    } else if (result.kind === "error") {
      const copy = getOAuthErrorCopy(result.errorKind);
      toast.error(copy.title, copy.body);
    }
  };

  const handleGoogleError = () => {
    const copy = getOAuthErrorCopy("retryable");
    toast.error(copy.title, copy.body);
  };

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (isPending || isGooglePending) return;
    const result = await start(values);
    if (result.kind === "success") {
      await fetchCurrentUser();
      toast.success("Signed in", "Welcome back to QuizHub.");
      router.replace(redirectTo);
    } else if (result.kind === "error") {
      const copy = getCredentialErrorCopy(result.errorKind);
      if (result.errorKind === "rate_limited") {
        toast.warning(copy.title, copy.body);
      } else {
        toast.error(copy.title, copy.body);
      }
    }
  });

  return (
    <AuthSplitLayout imageAlt="Login background" asideLabel="Login background">
      <header className="space-y-10">
        <h2 className="text-3xl font-bold text-foreground">Welcome back!</h2>
        <p className="text-xs text-muted-foreground">
          New here?{" "}
          <Link
            href="/signup"
            className="text-foreground hover:text-muted-foreground font-semibold transition-colors underline"
          >
            Create an account
          </Link>
        </p>
      </header>

      <section aria-label="Sign in to your account">
        {googleErrorKind && (
          <div
            role="alert"
            aria-live="polite"
            className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive mb-4"
          >
            <RenderOAuthError errorKind={googleErrorKind} />
          </div>
        )}

        {errorKind && (
          <div
            role="alert"
            aria-live="polite"
            className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive mb-4"
          >
            <RenderCredentialError errorKind={errorKind} />
          </div>
        )}

        <form
          onSubmit={onSubmit}
          className="space-y-5"
          aria-label="Sign in to your account"
        >
          <div className="space-y-2">
            <Label htmlFor="email">Email address</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              {...register("email")}
              className="h-12 text-primary"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : undefined}
              disabled={isPending || isGooglePending}
              autoComplete="email"
            />
            {errors.email && (
              <p
                id="email-error"
                className="text-xs text-destructive"
                role="alert"
              >
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <PasswordInput
              id="password"
              placeholder="Enter your password"
              {...register("password")}
              className="h-12 pr-12 text-primary"
              toggleClassName="right-4"
              revealLabel="Show password"
              hideLabel="Hide password"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : undefined}
              disabled={isPending || isGooglePending}
              autoComplete="current-password"
            />
            {errors.password && (
              <p
                id="password-error"
                className="text-xs text-destructive"
                role="alert"
              >
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Controller
                name="rememberMe"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="remember"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    className="text-brand"
                    disabled={isPending || isGooglePending}
                  />
                )}
              />
              <Label
                htmlFor="remember"
                className="text-xs text-muted-foreground cursor-pointer select-none"
              >
                Keep me signed in
              </Label>
            </div>
            <Link
              href="/forgot-password"
              className="text-xs text-foreground hover:text-muted-foreground font-medium transition-colors underline"
            >
              Forgot password?
            </Link>
          </div>

          <Button
            type="submit"
            disabled={isPending || isGooglePending}
            size="lg"
            className="w-full h-12 font-semibold rounded-xl"
          >
            {isPending ? (
              <div
                className="flex items-center gap-2"
                role="status"
                aria-label="Signing in, please wait"
              >
                <div
                  className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin"
                  aria-hidden="true"
                />
                Signing in...
              </div>
            ) : (
              <span>Sign in</span>
            )}
          </Button>
        </form>

        {isAvailable && (
          <div
            className="relative my-5"
            role="presentation"
            aria-label="Or continue with Google"
          >
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">
                Or continue with
              </span>
            </div>
          </div>
        )}

        <GoogleSignInButton
          isAvailable={isAvailable}
          disabled={isPending || isGooglePending}
          isLoading={googleState.status === "exchange_pending"}
          onCredential={handleGoogleCredential}
          onError={handleGoogleError}
          className="w-full"
        />

        <footer className="text-xs text-center text-muted-foreground mt-8 leading-relaxed">
          By signing in, you agree to our{" "}
          <button
            type="button"
            onClick={() => setLegalDoc("terms")}
            className="text-foreground hover:text-muted-foreground transition-colors underline cursor-pointer"
          >
            Terms
          </button>{" "}
          &{" "}
          <button
            type="button"
            onClick={() => setLegalDoc("privacy")}
            className="text-foreground hover:text-muted-foreground transition-colors underline cursor-pointer"
          >
            Privacy Policy
          </button>
        </footer>
      </section>

      <LegalDocumentModal
        documentId={legalDoc}
        onClose={() => setLegalDoc(null)}
        onSelectDocument={setLegalDoc}
      />
    </AuthSplitLayout>
  );
}

export function LoginPageView() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginPageContent />
    </Suspense>
  );
}
