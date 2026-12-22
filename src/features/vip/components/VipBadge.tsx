import { Crown } from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

import type React from "react";

export interface VipBadgeProps {
  size?: "xs" | "sm";
  className?: string;
}

export function VipBadge({
  size = "xs",
  className,
}: VipBadgeProps): React.ReactElement {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border border-blue-500/35 bg-blue-500/10 font-mono font-semibold tracking-wide text-blue-600 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-300",
        size === "xs" ? "px-1.5 py-0.5 text-[10px] leading-none" : "px-2 py-0.5 text-xs",
        className,
      )}
      aria-label="VIP member"
      data-testid="vip-badge"
    >
      <Crown
        className={cn(size === "xs" ? "h-2.5 w-2.5" : "h-3 w-3")}
        aria-hidden="true"
      />
      VIP
    </span>
  );
}
