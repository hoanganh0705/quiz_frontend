import { Loader2 } from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "default" | "primary" | "secondary";
  text?: string;
  className?: string;
  fullScreen?: boolean;
}

const sizeMap = {
  sm: "w-4 h-4",
  md: "w-6 h-6",
  lg: "w-10 h-10",
  xl: "w-16 h-16",
};

const textSizeMap = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
  xl: "text-lg",
};

const variantMap = {
  default: "text-foreground-secondary",
  primary: "text-default",
  secondary: "text-muted-foreground",
};

export function LoadingSpinner({
  size = "md",
  variant = "primary",
  text,
  className,
  fullScreen = false,
}: LoadingSpinnerProps) {
  const content = (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2",
        className,
      )}
    >
      <Loader2
        className={cn(sizeMap[size], variantMap[variant], "animate-spin")}
      />
      {text && (
        <p className={cn(textSizeMap[size], "text-foreground-secondary")}>
          {text}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        {content}
      </div>
    );
  }

  return content;
}
