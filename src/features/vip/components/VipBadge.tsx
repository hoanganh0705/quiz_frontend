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
        "inline-flex shrink-0 items-center gap-1 rounded-full border-2 border-border bg-brutal-yellow font-mono font-extrabold tracking-tight text-sidebar-accent-foreground brutal-shadow-xs",
        size === "xs"
          ? "px-2 py-0.5 text-[10px] leading-none"
          : "px-2.5 py-0.5 text-xs",
        className,
      )}
      aria-label="VIP member"
      data-testid="vip-badge"
    >
      <Crown
        className={cn(
          "stroke-[2.5]",
          size === "xs" ? "h-2.5 w-2.5" : "h-3.5 w-3.5",
        )}
        aria-hidden="true"
      />
      VIP
    </span>
  );
}
