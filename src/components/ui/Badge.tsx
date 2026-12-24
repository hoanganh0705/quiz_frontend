import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/shared/utils/merge-class-names";

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-full border-2 px-2.5 py-0.5 text-xs font-bold w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive transition-[color,box-shadow] overflow-hidden",
  {
    variants: {
      variant: {
        default:
          "border-border bg-primary text-primary-foreground [a&]:hover:bg-primary/90",
        secondary:
          "border-border bg-brutal-yellow-soft text-foreground [a&]:hover:bg-brutal-yellow [a&]:hover:text-sidebar-accent-foreground",
        destructive:
          "border-border bg-destructive text-destructive-foreground [a&]:hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
        outline:
          "border-border bg-card text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
        "difficulty-easy":
          "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-700/60 dark:border-emerald-400/50",
        "difficulty-medium":
          "bg-amber-400/25 text-amber-900 dark:text-amber-300 border-amber-700/60 dark:border-amber-400/50",
        "difficulty-hard":
          "bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-700/60 dark:border-rose-400/50",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
