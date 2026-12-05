"use client";

import { memo, useCallback, useMemo, useState } from "react";

import { Link2, Loader2, X } from "lucide-react";

import { coerceToApiError } from "@/lib/api";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { isGoogleAuthConfigured } from "@/features/auth/config/google-identity.config";
import { acquireGoogleIdToken } from "@/features/auth/forms/use-google-login";
import {
  useLinkGoogleAccount,
  useOAuthAccounts,
  useUnlinkGoogleAccount,
} from "@/features/users/hooks/useOAuthAccounts";

import { FormErrorBanner } from "@/components/primitives/form/FormErrorBanner";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Skeleton } from "@/components/ui/Skeleton";

import type { UserMeResponseDto } from "@/features/users/types/user-backend";

export interface ConnectedAccountsProps {
  profile: UserMeResponseDto | null;
}

function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export const ConnectedAccounts = memo(function ConnectedAccounts({
  profile,
}: ConnectedAccountsProps) {
  const toast = useToast();
  const accountsQuery = useOAuthAccounts();
  const linkGoogle = useLinkGoogleAccount();
  const unlinkGoogle = useUnlinkGoogleAccount();

  const [confirmDisconnectOpen, setConfirmDisconnectOpen] = useState(false);
  const [isAcquiringToken, setIsAcquiringToken] = useState(false);
  const [bannerError, setBannerError] = useState<{
    title: string;
    body: string;
    code: string;
  } | null>(null);

  const googleAccount = useMemo(
    () =>
      (accountsQuery.data ?? []).find((acc) => acc.provider === "google") ??
      null,
    [accountsQuery.data],
  );

  const isGoogleConfigured = isGoogleAuthConfigured();
  const isBusy =
    isAcquiringToken || linkGoogle.isPending || unlinkGoogle.isPending;

  const handleConnectGoogle = useCallback(async () => {
    setBannerError(null);
    setIsAcquiringToken(true);
    try {
      const idToken = await acquireGoogleIdToken();
      if (!idToken) {
        setBannerError({
          title: "Google link unavailable",
          body: "Google sign-in was cancelled or unavailable. Check browser popup/One-Tap permissions and try again.",
          code: "OAUTH_CANCELLED",
        });
        return;
      }

      await linkGoogle.mutateAsync({ idToken });
      toast.push({
        title: "Google account linked",
        body: "You can now sign in with your Google account.",
        durationMs: 4000,
        variant: "success",
      });
    } catch (err) {
      const apiErr = coerceToApiError(err);
      setBannerError({
        title: apiErr.title || "Failed to link Google account",
        body: apiErr.message || "Failed to link Google account.",
        code: apiErr.code || "GLOBAL_UNKNOWN",
      });
      pushErrorToast(toast, apiErr, "Failed to link Google account");
    } finally {
      setIsAcquiringToken(false);
    }
  }, [linkGoogle, toast]);

  const handleDisconnectConfirm = useCallback(async () => {
    setBannerError(null);
    setConfirmDisconnectOpen(false);
    try {
      await unlinkGoogle.mutateAsync();
      toast.push({
        title: "Google account disconnected",
        body: "Your Google account link has been removed.",
        durationMs: 4000,
        variant: "success",
      });
    } catch (err) {
      const apiErr = coerceToApiError(err);
      setBannerError({
        title: apiErr.title || "Failed to disconnect Google account",
        body: apiErr.message || "Failed to disconnect Google account.",
        code: apiErr.code || "GLOBAL_UNKNOWN",
      });
      pushErrorToast(toast, apiErr, "Failed to disconnect Google account");
    }
  }, [toast, unlinkGoogle]);

  if (!profile) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-36 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Connected Accounts
        </h2>
        <p className="text-sm text-muted-foreground">
          Manage linked third-party sign-in providers for your QuizHub account.
        </p>
      </div>

      {bannerError && (
        <FormErrorBanner
          lastError={bannerError}
          onDismiss={() => setBannerError(null)}
        />
      )}

      <Card className="bg-card border-border rounded-xl gap-0 py-0 shadow-xs overflow-hidden">
        <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-center justify-between gap-4">
          <div className="space-y-1">
            <CardTitle>
              <h3 className="text-base font-semibold text-foreground">
                Social Providers
              </h3>
            </CardTitle>
            <CardDescription>
              Link Google for single-click sign-in across sessions.
            </CardDescription>
          </div>
          <span className="inline-flex items-center rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs font-mono tabular-nums text-muted-foreground shrink-0">
            {googleAccount ? "1/1 linked" : "0/1 linked"}
          </span>
        </CardHeader>

        <CardContent className="p-6">
          {accountsQuery.isLoading ? (
            <Skeleton className="h-12 w-full rounded-lg" />
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-lg bg-muted/70 shrink-0">
                  <GoogleIcon />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-medium text-foreground">
                      Google
                    </h4>
                    {googleAccount && (
                      <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                        Connected
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground truncate">
                    {googleAccount
                      ? `Linked on ${new Date(googleAccount.createdAt).toLocaleDateString()}`
                      : isGoogleConfigured
                        ? "Sign in with Google for quick access."
                        : "Google OAuth client ID is not configured in this environment."}
                  </p>
                </div>
              </div>

              {googleAccount ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-10 sm:h-9 shrink-0 self-start sm:self-auto text-destructive hover:text-destructive"
                  disabled={isBusy}
                  onClick={() => setConfirmDisconnectOpen(true)}
                  aria-label="Disconnect Google account"
                >
                  {unlinkGoogle.isPending ? (
                    <Loader2
                      className="h-4 w-4 mr-2 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <X className="h-4 w-4 mr-2" aria-hidden="true" />
                  )}
                  Disconnect
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-10 sm:h-9 shrink-0 self-start sm:self-auto"
                  disabled={isBusy || !isGoogleConfigured}
                  onClick={() => void handleConnectGoogle()}
                  aria-label="Connect Google account"
                >
                  {isAcquiringToken || linkGoogle.isPending ? (
                    <Loader2
                      className="h-4 w-4 mr-2 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Link2 className="h-4 w-4 mr-2" aria-hidden="true" />
                  )}
                  Connect Google
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={confirmDisconnectOpen}
        onOpenChange={(open) => !open && setConfirmDisconnectOpen(false)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect Google Account</DialogTitle>
            <DialogDescription>
              Are you sure you want to disconnect your Google account? You can
              continue signing in using your QuizHub email and password.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDisconnectOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleDisconnectConfirm()}
            >
              Disconnect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
});
