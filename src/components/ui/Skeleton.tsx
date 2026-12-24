import { cn } from "@/shared/utils/merge-class-names";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "bg-muted border-2 border-border/20 motion-safe:animate-pulse rounded-xl",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
