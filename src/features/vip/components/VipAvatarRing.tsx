import { cn } from "@/shared/utils/merge-class-names";

import type React from "react";

export type VipAvatarRingSize = "sm" | "md" | "lg";

const OUTER_PADDING_MAP: Readonly<Record<VipAvatarRingSize, string>> = {
  sm: "p-[2px]",
  md: "p-[2.5px]",
  lg: "p-[3px]",
};

const INNER_GAP_MAP: Readonly<Record<VipAvatarRingSize, string>> = {
  sm: "p-[1.5px]",
  md: "p-[2px]",
  lg: "p-[2.5px]",
};

export interface VipAvatarRingProps {
  isVip?: boolean | null;
  size?: VipAvatarRingSize;
  gapClassName?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Wraps a circular avatar in a Google-style smooth blue-to-lavender halo ring
 * when `isVip` is true. Renders `children` directly for non-VIP users.
 */
export function VipAvatarRing({
  isVip,
  size = "sm",
  gapClassName = "bg-background",
  className,
  children,
}: VipAvatarRingProps): React.ReactElement {
  if (!isVip) {
    return <>{children}</>;
  }

  return (
    <span
      className={cn(
        "vip-avatar-ring inline-flex shrink-0 items-center justify-center rounded-full",
        OUTER_PADDING_MAP[size],
        className,
      )}
      data-testid="vip-avatar-ring"
    >
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full",
          gapClassName,
          INNER_GAP_MAP[size],
        )}
      >
        {children}
      </span>
    </span>
  );
}
