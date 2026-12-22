"use client";

import * as React from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { Star } from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

export interface StarRatingInputProps {
  value: number | null;

  onValueChange: (value: number) => void;

  disabled?: boolean;

  ariaLabel?: string;

  errorMessage?: string;

  className?: string;
}

const STAR_VALUES: readonly number[] = [1, 2, 3, 4, 5];

export function StarRatingInput({
  value,
  onValueChange,
  disabled = false,
  ariaLabel = "Rating",
  errorMessage,
  className,
}: StarRatingInputProps): React.ReactElement {
  const reactId = React.useId();
  const errorId = `${reactId}-error`;
  const [hoveredValue, setHoveredValue] = React.useState<number | null>(null);

  const normalizedValue =
    typeof value === "number" && value >= 1 && value <= 5 ? String(value) : "";

  const activePreviewValue =
    !disabled && hoveredValue !== null ? hoveredValue : value;

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-center gap-3">
        <RadioGroupPrimitive.Root
          value={normalizedValue}
          onValueChange={(next) => {
            const parsed = Number.parseInt(next, 10);
            if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 5) {
              onValueChange(parsed);
            }
          }}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-invalid={errorMessage ? true : undefined}
          aria-describedby={errorMessage ? errorId : undefined}
          onMouseLeave={() => setHoveredValue(null)}
          className="inline-flex items-center gap-1"
        >
          {STAR_VALUES.map((starValue) => {
            const isFilled =
              typeof activePreviewValue === "number" &&
              activePreviewValue >= starValue;
            return (
              <RadioGroupPrimitive.Item
                key={starValue}
                value={String(starValue)}
                aria-label={`${starValue} ${starValue === 1 ? "star" : "stars"}`}
                onMouseEnter={() => {
                  if (!disabled) setHoveredValue(starValue);
                }}
                className={cn(
                  "inline-flex size-9 items-center justify-center rounded-md border border-transparent bg-transparent p-0 transition-colors cursor-pointer",
                  "hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  disabled && "cursor-not-allowed opacity-50 hover:bg-transparent",
                )}
              >
                <Star
                  aria-hidden="true"
                  data-testid={`star-rating-icon-${starValue}`}
                  className={cn(
                    "size-6 transition-colors",
                    isFilled
                      ? "fill-amber-400 text-amber-400"
                      : "fill-transparent text-muted-foreground/60",
                  )}
                />
              </RadioGroupPrimitive.Item>
            );
          })}
        </RadioGroupPrimitive.Root>

        <span className="text-xs font-mono tabular-nums text-muted-foreground">
          {typeof value === "number" ? `${value} / 5` : "Select a star"}
        </span>
      </div>
      {errorMessage ? (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
