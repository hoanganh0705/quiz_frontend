"use client";

import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Clock } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

import { cn } from "@/shared/utils/merge-class-names";

const TIME_RE = /^(\d{1,2}):(\d{2})$/;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}

/**
 * Strictly parses a `HH:mm` 24-hour time string into `{ hours, minutes }`.
 */
export function parseTimeInput(
  value: string,
): { hours: number; minutes: number } | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  const match = TIME_RE.exec(trimmed);
  if (match === null) return null;

  const hours = Number.parseInt(match[1]!, 10);
  const minutes = Number.parseInt(match[2]!, 10);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }
  return { hours, minutes };
}

export interface TimeInputProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  popoverAlign?: "start" | "end";
  inputTestId?: string;
  clockButtonTestId?: string;
  clockButtonLabel?: string;
  className?: string;
  inputClassName?: string;
}

export function TimeInput({
  id,
  name,
  value,
  onChange,
  placeholder = "HH:mm",
  disabled = false,
  ariaLabel,
  popoverAlign = "end",
  inputTestId,
  clockButtonTestId,
  clockButtonLabel = "Open time picker",
  className,
  inputClassName,
}: TimeInputProps): React.ReactElement {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const parsed = useMemo(() => parseTimeInput(draft), [draft]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current !== null &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleTextChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value;
      setDraft(next);
      if (next.trim().length === 0) {
        onChange("");
        return;
      }
      const nextParsed = parseTimeInput(next);
      if (nextParsed !== null) {
        onChange(`${pad2(nextParsed.hours)}:${pad2(nextParsed.minutes)}`);
      }
    },
    [onChange],
  );

  const handleSelectTime = useCallback(
    (hours: number, minutes: number) => {
      const formatted = `${pad2(hours)}:${pad2(minutes)}`;
      setDraft(formatted);
      onChange(formatted);
    },
    [onChange],
  );

  const selectedHours = parsed?.hours ?? 0;
  const selectedMinutes = parsed?.minutes ?? 0;

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative flex items-center">
        <Input
          id={id}
          name={name}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          disabled={disabled}
          value={draft}
          onChange={handleTextChange}
          placeholder={placeholder}
          aria-label={ariaLabel}
          data-testid={inputTestId}
          className={cn(
            "pr-10 font-mono text-sm tabular-nums",
            inputClassName,
          )}
        />
        <button
          type="button"
          onClick={() => !disabled && setOpen((prev) => !prev)}
          disabled={disabled}
          aria-label={clockButtonLabel}
          aria-expanded={open}
          aria-haspopup="dialog"
          data-testid={clockButtonTestId}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          <Clock className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {open && !disabled ? (
        <div
          role="dialog"
          aria-label="Time picker"
          className={cn(
            "absolute top-full z-50 mt-1.5 w-52 rounded-2xl border-2 border-border bg-popover p-3 text-popover-foreground brutal-shadow-md",
            popoverAlign === "end" ? "right-0" : "left-0",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Time (24h)
            </span>
            <div className="flex items-center gap-1 font-mono text-xs tabular-nums">
              <select
                aria-label="Hour"
                value={selectedHours}
                onChange={(event) =>
                  handleSelectTime(
                    Number.parseInt(event.target.value, 10),
                    selectedMinutes,
                  )
                }
                className="h-8 rounded-md border border-input bg-background px-1.5 text-xs text-foreground outline-none focus-visible:border-default focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                {HOURS.map((hour) => (
                  <option key={hour} value={hour}>
                    {pad2(hour)}
                  </option>
                ))}
              </select>
              <span aria-hidden="true">:</span>
              <select
                aria-label="Minute"
                value={selectedMinutes}
                onChange={(event) =>
                  handleSelectTime(
                    selectedHours,
                    Number.parseInt(event.target.value, 10),
                  )
                }
                className="h-8 rounded-md border border-input bg-background px-1.5 text-xs text-foreground outline-none focus-visible:border-default focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                {MINUTES.map((minute) => (
                  <option key={minute} value={minute}>
                    {pad2(minute)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground"
              onClick={() => {
                setDraft("");
                onChange("");
                setOpen(false);
              }}
              disabled={draft.length === 0}
            >
              Clear
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              className="h-7 px-3 text-xs"
              onClick={() => setOpen(false)}
            >
              Done
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
