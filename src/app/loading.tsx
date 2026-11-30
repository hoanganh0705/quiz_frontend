import { Loader2 } from "lucide-react";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";
import { cn } from "@/shared/utils/merge-class-names";

export default function Loading() {
  return (
    <div
      className={cn(
        PAGE_CONTAINER_CLASS,
        "bg-background flex items-center justify-center",
      )}
      role="status"
      aria-live="polite"
    >
      <div className="text-center">
        <Loader2
          className="w-12 h-12 text-default animate-spin motion-reduce:animate-none mx-auto mb-4"
          aria-hidden="true"
        />
        <p className="text-muted-foreground text-sm">Loading...</p>
      </div>
    </div>
  );
}
