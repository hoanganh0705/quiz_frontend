"use client";

import * as React from "react";

import * as ProgressPrimitive from "@radix-ui/react-progress";

import { cn } from "@/shared/utils/merge-class-names";

function Progress({
  className,
  value,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root>) {
  const clampedValue =
    typeof value === "number" && Number.isFinite(value)
      ? Math.min(100, Math.max(0, value))
      : value;

  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      value={clampedValue}
      className={cn(
        "bg-muted relative h-3 w-full overflow-hidden rounded-full border-2 border-border",
        className,
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="bg-default h-full w-full flex-1 transition-all"
        style={{ transform: `translateX(-${100 - (clampedValue ?? 0)}%)` }}
      />
    </ProgressPrimitive.Root>
  );
}

export { Progress };
