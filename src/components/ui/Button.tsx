import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/shared/utils/merge-class-names";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-bold disabled:pointer-events-none disabled:opacity-100 disabled:bg-muted disabled:text-muted-foreground disabled:border-border/35 disabled:shadow-none [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "border-2 border-border bg-default text-default-foreground brutal-shadow-sm brutal-press hover:bg-default-hover",
        destructive:
          "border-2 border-border bg-destructive text-destructive-foreground brutal-shadow-sm brutal-press hover:bg-destructive/90 focus-visible:outline-destructive",
        outline:
          "border-2 border-border bg-card text-foreground brutal-shadow-sm brutal-press hover:bg-accent hover:text-accent-foreground",
        secondary:
          "border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-sm brutal-press hover:bg-brutal-yellow/90",
        ghost:
          "border-2 border-transparent bg-transparent text-foreground transition-colors hover:border-border/30 hover:bg-accent hover:text-accent-foreground",
        link: "text-brand font-bold underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2 has-[>svg]:px-3",
        sm: "h-9 rounded-lg gap-1.5 px-3 text-xs has-[>svg]:px-2.5",
        lg: "h-11 rounded-xl px-6 text-sm has-[>svg]:px-4",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
