"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";

import { ArrowLeft, Home, ShieldOff } from "lucide-react";

import { EmptyState, type EmptyStateAction } from "@/components/ui/EmptyState";
import { cn } from "@/shared/utils/merge-class-names";

export type PermissionDeniedVariant = "route" | "control" | "self-action";

export interface PermissionDeniedNoticeProps {
  variant?: PermissionDeniedVariant;
  className?: string;
}

const COPY: Readonly<
  Record<PermissionDeniedVariant, { title: string; description: string }>
> = Object.freeze({
  route: {
    title: "Restricted to administrators",
    description:
      "You don't have permission to view this page. Contact an administrator if you think this is a mistake.",
  },
  control: {
    title: "Action not available",
    description: "This action is not available for your account.",
  },
  "self-action": {
    title: "Action not available on your own account",
    description: "You cannot perform this action on your own account.",
  },
});

function RoutePermissionDeniedNotice({ className }: { className?: string }) {
  const router = useRouter();
  const copy = COPY.route;

  const handleGoBack = useCallback(() => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }, [router]);

  const actions: EmptyStateAction[] = [
    {
      label: "Go back",
      onClick: handleGoBack,
      variant: "outline",
      icon: ArrowLeft,
    },
    {
      label: "Return home",
      href: "/",
      variant: "default",
      icon: Home,
    },
  ];

  return (
    <div
      className={cn(
        "flex min-h-[70vh] w-full items-center justify-center p-4 md:p-8",
        className,
      )}
    >
      <div className="w-full max-w-md rounded-2xl border-2 border-border bg-card brutal-shadow-md">
        <EmptyState
          icon={ShieldOff}
          title={copy.title}
          description={copy.description}
          actions={actions}
          size="md"
          headingLevel="h2"
        />
      </div>
    </div>
  );
}

export function PermissionDeniedNotice({
  variant = "route",
  className,
}: PermissionDeniedNoticeProps) {
  if (variant === "route") {
    return <RoutePermissionDeniedNotice className={className} />;
  }

  const copy = COPY[variant];
  return (
    <EmptyState
      icon={ShieldOff}
      title={copy.title}
      description={copy.description}
      className={className}
      size="md"
    />
  );
}
