import * as React from "react";

import { cn } from "@/shared/utils/merge-class-names";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "border-border placeholder:text-muted-foreground selection:bg-brutal-yellow selection:text-sidebar-accent-foreground focus-visible:border-brand focus-visible:brutal-shadow-xs focus-visible:ring-[3px] focus-visible:ring-ring/20 aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 bg-card flex field-sizing-content min-h-20 w-full rounded-xl border-2 px-3.5 py-2.5 text-base font-medium transition-[color,box-shadow,border-color] outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
