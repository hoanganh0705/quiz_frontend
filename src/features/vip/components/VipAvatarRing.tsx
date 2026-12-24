import { Crown } from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

import type React from "react";

export type VipAvatarRingSize = "sm" | "md" | "lg";

const FRAME_PADDING_MAP: Readonly<Record<VipAvatarRingSize, string>> = {
  sm: "p-[2px]",
  md: "p-[3px]",
  lg: "p-[4px]",
};

const PIN_SIZE_MAP: Readonly<Record<VipAvatarRingSize, string>> = {
  sm: "-top-1.5 -right-1.5 size-4",
  md: "-top-2 -right-2 size-5",
  lg: "-top-2 -right-2 size-6",
};

const ICON_SIZE_MAP: Readonly<Record<VipAvatarRingSize, string>> = {
  sm: "size-2.5",
  md: "size-3",
  lg: "size-3.5",
};

export interface VipAvatarRingProps {
  isVip?: boolean | null;
  size?: VipAvatarRingSize;
  gapClassName?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Neo-Brutalist / Playful Editorial VIP sticker frame:
 * Replaces the old gradient circle with a crisp dark-ink bordered signal-yellow
 * badge frame and a tilted mini crown sticker pin. Renders `children` directly
 * for non-VIP users.
 */
export function VipAvatarRing({
  isVip,
  size = "sm",
  gapClassName = "bg-card",
  className,
  children,
}: VipAvatarRingProps): React.ReactElement {
  if (!isVip) {
    return <>{children}</>;
  }

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full border-2 border-border bg-brutal-yellow brutal-shadow-xs",
        FRAME_PADDING_MAP[size],
        className,
      )}
      data-testid="vip-avatar-ring"
    >
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full",
          gapClassName,
        )}
      >
        {children}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute z-10 flex items-center justify-center rounded-full border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground rotate-12",
          PIN_SIZE_MAP[size],
        )}
      >
        <Crown
          className={cn("stroke-[2.5]", ICON_SIZE_MAP[size])}
          aria-hidden="true"
        />
      </span>
    </span>
  );
}
