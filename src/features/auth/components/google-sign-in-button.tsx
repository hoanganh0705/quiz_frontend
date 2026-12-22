"use client";

import { memo, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { getGoogleClientId } from "@/features/auth/config/google-identity.config";
import { COPY_KEYS, resolveCopy } from "@/features/auth/copy/login-copy";
import {
  loadGoogleSDK,
  type GoogleTokenResponse,
} from "@/features/auth/utils/google-sdk-loader";

export interface GoogleSignInButtonProps {
  isAvailable: boolean;

  disabled?: boolean;

  isLoading?: boolean;

  onCredential?: (idToken: string) => void;

  onError?: () => void;

  className?: string;
}

const GSI_BUTTON_WIDTH = 400;
const GSI_BUTTON_HEIGHT = 40;

const GoogleLogo = memo(function GoogleLogo() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
});

export const GoogleSignInButton = memo(function GoogleSignInButton({
  isAvailable,
  disabled = false,
  isLoading = false,
  onCredential,
  onError,
  className,
}: GoogleSignInButtonProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const gsiContainerRef = useRef<HTMLDivElement | null>(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);

  const [isSdkReady, setIsSdkReady] = useState(false);
  const [scale, setScale] = useState<{ x: number; y: number }>({ x: 1, y: 1.2 });

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  }, [onCredential, onError]);

  useEffect(() => {
    if (!isAvailable || !wrapperRef.current) return;

    const updateScale = () => {
      if (!wrapperRef.current) return;
      const rect = wrapperRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nextX = Math.max(1, rect.width / GSI_BUTTON_WIDTH);
      const nextY = Math.max(1, rect.height / GSI_BUTTON_HEIGHT);
      setScale((prev) =>
        Math.abs(prev.x - nextX) < 0.01 && Math.abs(prev.y - nextY) < 0.01
          ? prev
          : { x: nextX, y: nextY },
      );
    };

    updateScale();

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(updateScale);
    observer.observe(wrapperRef.current);
    return () => observer.disconnect();
  }, [isAvailable]);

  useEffect(() => {
    if (!isAvailable) return;

    let cancelled = false;
    const clientId = getGoogleClientId();
    if (!clientId) return;

    void loadGoogleSDK().then((google) => {
      if (cancelled) return;

      if (!google || !gsiContainerRef.current) {
        setIsSdkReady(false);
        return;
      }

      if (typeof google.accounts.id.initialize === "function") {
        google.accounts.id.initialize({
          client_id: clientId,
          callback: (response: GoogleTokenResponse) => {
            if (response.credential) {
              onCredentialRef.current?.(response.credential);
            } else {
              onErrorRef.current?.();
            }
          },
        });
      }

      gsiContainerRef.current.innerHTML = "";
      google.accounts.id.renderButton(gsiContainerRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        logo_alignment: "center",
        width: GSI_BUTTON_WIDTH,
      });

      setIsSdkReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [isAvailable]);

  if (!isAvailable) {
    return null;
  }

  const isDisabled = disabled || isLoading || !isSdkReady;

  return (
    <div
      ref={wrapperRef}
      className={`group relative w-full overflow-hidden rounded-xl ${
        isDisabled ? "cursor-not-allowed" : "cursor-pointer"
      } ${className ?? ""}`}
    >
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full h-12 rounded-xl group-hover:bg-accent group-hover:text-accent-foreground"
        disabled={isDisabled}
        tabIndex={-1}
        aria-label={resolveCopy(COPY_KEYS.button.continueWithGoogle)}
      >
        {isLoading ? (
          <>
            <span
              className="w-5 h-5 border-2 border-muted-foreground/30 border-t-muted-foreground rounded-full animate-spin"
              aria-hidden="true"
            />
            <span>{resolveCopy(COPY_KEYS.button.signingInWithGoogle)}</span>
          </>
        ) : (
          <>
            <GoogleLogo />
            <span>{resolveCopy(COPY_KEYS.button.continueWithGoogle)}</span>
          </>
        )}
      </Button>

      <div
        ref={gsiContainerRef}
        aria-hidden={isDisabled}
        className={`absolute inset-0 flex items-center justify-center opacity-[0.001] ${
          isDisabled ? "pointer-events-none" : "cursor-pointer"
        }`}
        style={{
          transform: `scale(${scale.x}, ${scale.y})`,
          transformOrigin: "center center",
        }}
      />
    </div>
  );
});
