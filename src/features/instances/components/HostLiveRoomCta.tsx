"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Loader2, Swords } from "lucide-react";

import { isApiError } from "@/lib/api/core/ApiError";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { useCreateInstance } from "@/features/instances/hooks/useCreateInstance";
import { VipUpgradeDialog } from "@/features/vip";

import { Button } from "@/components/ui/Button";

import { cn } from "@/shared/utils/merge-class-names";

export interface HostLiveRoomCtaProps {
  quizId: string;
  idOrSlug?: string | null;
  className?: string;
}

export function HostLiveRoomCta({
  quizId,
  idOrSlug,
  className,
}: HostLiveRoomCtaProps) {
  const router = useRouter();
  const toast = useToast();
  const { bootstrapState, currentUser } = useAuthSession();
  const isAuthenticated =
    bootstrapState === "authenticated" && currentUser !== null;

  const { create, isCreating, error } = useCreateInstance();
  const [vipDialogOpen, setVipDialogOpen] = React.useState(false);

  const returnPath = idOrSlug ? `/quizzes/${idOrSlug}` : `/quizzes/${quizId}`;

  if (!isAuthenticated) {
    return (
      <Button
        asChild
        variant="outline"
        className={cn(
          "h-10 w-full min-w-40 border-brand/40 text-brand hover:bg-brand/10 hover:text-brand dark:border-violet-500/50 dark:text-violet-300 dark:hover:bg-violet-950/40 dark:hover:text-violet-200 sm:w-44",
          className,
        )}
        data-testid="quiz-signin-to-host"
      >
        <Link href={`/login?returnUrl=${encodeURIComponent(returnPath)}`}>
          <Swords aria-hidden="true" className="mr-2 h-4 w-4" />
          Host Live Battle
        </Link>
      </Button>
    );
  }

  const handleHost = async () => {
    try {
      const res = await create({ quizId });
      if (res?.instanceId) {
        if (router) {
          router.push(`/instances/${res.instanceId}`);
        } else if (typeof window !== "undefined") {
          window.location.assign(`/instances/${res.instanceId}`);
        }
      }
    } catch (err) {
      if (isApiError(err) && err.code === "VIP_REQUIRED_LARGE_ROOM") {
        setVipDialogOpen(true);
        return;
      }
      pushErrorToast(toast, err, "Couldn't create live room");
    }
  };

  return (
    <div className="flex flex-col items-center">
      <Button
        type="button"
        variant="outline"
        className={cn(
          "h-10 w-full min-w-40 border-brand/40 text-brand hover:bg-brand/10 hover:text-brand dark:border-violet-500/50 dark:text-violet-300 dark:hover:bg-violet-950/40 dark:hover:text-violet-200 font-medium sm:w-44",
          className,
        )}
        onClick={handleHost}
        disabled={isCreating}
        data-testid="quiz-host-live-battle-button"
        aria-label="Host live multiplayer battle for this quiz"
      >
        {isCreating ? (
          <>
            <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
            Creating Room…
          </>
        ) : (
          <>
            <Swords aria-hidden="true" className="mr-2 h-4 w-4" />
            Host Live Battle
          </>
        )}
      </Button>
      {error && (
        <span
          className="mt-1 text-xs text-destructive"
          role="alert"
          data-testid="host-live-battle-error"
        >
          {error.message || "Failed to create room. Please try again."}
        </span>
      )}
      <VipUpgradeDialog
        open={vipDialogOpen}
        onOpenChange={setVipDialogOpen}
        trigger="large-room"
      />
    </div>
  );
}
