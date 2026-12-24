"use client";

import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Calendar, ChevronLeft, ChevronRight, Clock } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

import { cn } from "@/shared/utils/merge-class-names";

const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const DATE_TIME_RE =
  /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2}))$/;

const DATE_ONLY_RE = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/;

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isValidCalendarParts(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): Date | null {
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  const parsed = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day ||
    parsed.getHours() !== hour ||
    parsed.getMinutes() !== minute
  ) {
    return null;
  }
  return parsed;
}

/**
 * Formats a Date or ISO timestamp string into local `YYYY-MM-DD HH:mm`.
 */
export function formatDateTimeInput(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/**
 * Formats a Date or ISO timestamp string into local `YYYY-MM-DD`.
 */
export function formatDateInput(value: Date | string): string {
  if (typeof value === "string") {
    const dateOnlyMatch = DATE_ONLY_RE.exec(value.trim());
    if (dateOnlyMatch !== null) {
      const year = Number.parseInt(dateOnlyMatch[1]!, 10);
      const month = Number.parseInt(dateOnlyMatch[2]!, 10);
      const day = Number.parseInt(dateOnlyMatch[3]!, 10);
      const parsed = isValidCalendarParts(year, month, day, 0, 0);
      if (parsed !== null) {
        return `${year}-${pad2(month)}-${pad2(day)}`;
      }
    }
  }
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Strictly parses a manual `YYYY-MM-DD HH:mm` (or `YYYY-MM-DDTHH:mm` / ISO) string
 * into a local `Date`, rejecting invalid calendar dates such as `2026-02-30`.
 */
export function parseDateTimeInput(value: string): Date | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;

  const match = DATE_TIME_RE.exec(trimmed);
  if (match !== null) {
    const year = Number.parseInt(match[1]!, 10);
    const month = Number.parseInt(match[2]!, 10);
    const day = Number.parseInt(match[3]!, 10);
    const hour = Number.parseInt(match[4]!, 10);
    const minute = Number.parseInt(match[5]!, 10);
    return isValidCalendarParts(year, month, day, hour, minute);
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trimmed)) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return null;
}

/**
 * Strictly parses a manual `YYYY-MM-DD` (or `YYYY/MM/DD`) date string into
 * a local midnight `Date`, rejecting invalid calendar dates such as `2026-02-30`.
 */
export function parseDateInput(value: string): Date | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;

  const match = DATE_ONLY_RE.exec(trimmed);
  if (match !== null) {
    const year = Number.parseInt(match[1]!, 10);
    const month = Number.parseInt(match[2]!, 10);
    const day = Number.parseInt(match[3]!, 10);
    return isValidCalendarParts(year, month, day, 0, 0);
  }

  return null;
}

function getCalendarDays(year: number, month: number): Date[] {
  const firstDayOfMonth = new Date(year, month, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Date[] = [];

  for (let i = startWeekday - 1; i >= 0; i -= 1) {
    cells.push(new Date(year, month, -i));
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }
  while (cells.length % 7 !== 0) {
    const nextOffset = cells.length - (startWeekday + daysInMonth) + 1;
    cells.push(new Date(year, month + 1, nextOffset));
  }
  return cells;
}

function resolveDefaultTimeForDay(
  day: Date,
  minDateTime: Date | undefined,
  fallbackHours: number,
  fallbackMinutes: number,
): { hours: number; minutes: number } {
  const candidate = new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    fallbackHours,
    fallbackMinutes,
    0,
    0,
  );
  if (
    minDateTime === undefined ||
    candidate.getTime() >= minDateTime.getTime()
  ) {
    return { hours: fallbackHours, minutes: fallbackMinutes };
  }
  const roundedMs =
    Math.ceil(minDateTime.getTime() / (5 * 60 * 1000)) * (5 * 60 * 1000);
  const adjusted = new Date(roundedMs);
  if (isSameCalendarDay(adjusted, day)) {
    return { hours: adjusted.getHours(), minutes: adjusted.getMinutes() };
  }
  return { hours: 23, minutes: 59 };
}

function viewAnchorOrToday(
  parsedValue: Date | null,
  minDateTime: Date | undefined,
  maxDateTime: Date | undefined,
): Date {
  return parsedValue ?? minDateTime ?? maxDateTime ?? new Date();
}

export interface DateTimeInputProps {
  id?: string;
  name?: string;
  mode?: "datetime" | "date";
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  minDateTime?: Date;
  maxDateTime?: Date;
  defaultHours?: number;
  defaultMinutes?: number;
  popoverAlign?: "start" | "end";
  ariaInvalid?: boolean | "true" | "false";
  ariaDescribedBy?: string;
  inputTestId?: string;
  calendarButtonTestId?: string;
  calendarButtonLabel?: string;
  className?: string;
  inputClassName?: string;
}

export function DateTimeInput({
  id,
  name,
  mode = "datetime",
  value,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  minDateTime,
  maxDateTime,
  defaultHours = 9,
  defaultMinutes = 0,
  popoverAlign = "start",
  ariaInvalid,
  ariaDescribedBy,
  inputTestId,
  calendarButtonTestId,
  calendarButtonLabel,
  className,
  inputClassName,
}: DateTimeInputProps): React.ReactElement {
  const isDateOnly = mode === "date";
  const resolvedPlaceholder =
    placeholder ?? (isDateOnly ? "YYYY-MM-DD" : "YYYY-MM-DD HH:mm");
  const resolvedCalendarLabel =
    calendarButtonLabel ??
    (isDateOnly ? "Open calendar date picker" : "Open calendar picker");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [popoverPlacement, setPopoverPlacement] = useState<"bottom" | "top">(
    "bottom",
  );

  const parsedValue = useMemo(
    () => (isDateOnly ? parseDateInput(value) : parseDateTimeInput(value)),
    [isDateOnly, value],
  );
  const initialViewAnchor =
    parsedValue ?? minDateTime ?? maxDateTime ?? new Date();

  const [viewYear, setViewYear] = useState<number>(() =>
    initialViewAnchor.getFullYear(),
  );
  const [viewMonth, setViewMonth] = useState<number>(() =>
    initialViewAnchor.getMonth(),
  );

  const today = useMemo(() => new Date(), []);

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

  const handleToggleOpen = useCallback(() => {
    if (disabled) return;
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        const anchor = parsedValue ?? minDateTime ?? maxDateTime ?? new Date();
        setViewYear(anchor.getFullYear());
        setViewMonth(anchor.getMonth());

        if (containerRef.current !== null && typeof window !== "undefined") {
          const rect = containerRef.current.getBoundingClientRect();
          const dialogContent = containerRef.current.closest(
            "[data-slot='dialog-content']",
          );
          const bounds = dialogContent
            ? dialogContent.getBoundingClientRect()
            : { top: 0, bottom: window.innerHeight };
          const spaceBelow = bounds.bottom - rect.bottom;
          const spaceAbove = rect.top - bounds.top;
          setPopoverPlacement(
            spaceBelow < 340 && spaceAbove > spaceBelow ? "top" : "bottom",
          );
        }
      }
      return next;
    });
  }, [disabled, maxDateTime, minDateTime, parsedValue]);

  const calendarDays = useMemo(
    () => getCalendarDays(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const isDayDisabled = useCallback(
    (day: Date): boolean => {
      if (minDateTime !== undefined) {
        const endOfDayMs = new Date(
          day.getFullYear(),
          day.getMonth(),
          day.getDate(),
          23,
          59,
          59,
          999,
        ).getTime();
        if (endOfDayMs < minDateTime.getTime()) return true;
      }
      if (maxDateTime !== undefined) {
        const startOfDayMs = new Date(
          day.getFullYear(),
          day.getMonth(),
          day.getDate(),
          0,
          0,
          0,
          0,
        ).getTime();
        if (startOfDayMs > maxDateTime.getTime()) return true;
      }
      return false;
    },
    [maxDateTime, minDateTime],
  );

  const handlePrevMonth = useCallback(() => {
    setViewMonth((prev) => {
      if (prev === 0) {
        setViewYear((y) => y - 1);
        return 11;
      }
      return prev - 1;
    });
  }, []);

  const handleNextMonth = useCallback(() => {
    setViewMonth((prev) => {
      if (prev === 11) {
        setViewYear((y) => y + 1);
        return 0;
      }
      return prev + 1;
    });
  }, []);

  const handleSelectDay = useCallback(
    (day: Date) => {
      if (isDayDisabled(day)) return;
      setViewYear(day.getFullYear());
      setViewMonth(day.getMonth());

      if (isDateOnly) {
        onChange(formatDateInput(day));
        return;
      }

      const baseHours = parsedValue?.getHours() ?? defaultHours;
      const baseMinutes = parsedValue?.getMinutes() ?? defaultMinutes;
      const { hours, minutes } = resolveDefaultTimeForDay(
        day,
        minDateTime,
        baseHours,
        baseMinutes,
      );
      const nextDate = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        hours,
        minutes,
        0,
        0,
      );
      onChange(formatDateTimeInput(nextDate));
    },
    [
      defaultHours,
      defaultMinutes,
      isDateOnly,
      isDayDisabled,
      minDateTime,
      onChange,
      parsedValue,
    ],
  );

  const anchorDate = viewAnchorOrToday(parsedValue, minDateTime, maxDateTime);
  const selectedHours =
    parsedValue?.getHours() ??
    (minDateTime !== undefined && isSameCalendarDay(minDateTime, anchorDate)
      ? minDateTime.getHours()
      : defaultHours);
  const selectedMinutes =
    parsedValue?.getMinutes() ??
    (minDateTime !== undefined && isSameCalendarDay(minDateTime, anchorDate)
      ? minDateTime.getMinutes()
      : defaultMinutes);

  const handleTimeChange = useCallback(
    (nextHour: number, nextMinute: number) => {
      const baseDate = parsedValue ?? minDateTime ?? new Date();
      const nextDate = new Date(
        baseDate.getFullYear(),
        baseDate.getMonth(),
        baseDate.getDate(),
        nextHour,
        nextMinute,
        0,
        0,
      );
      onChange(formatDateTimeInput(nextDate));
    },
    [minDateTime, onChange, parsedValue],
  );

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative flex items-center">
        <Input
          id={id}
          name={name}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          required={required}
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={resolvedPlaceholder}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          data-testid={inputTestId}
          className={cn(
            "pr-10 font-mono text-sm tabular-nums",
            inputClassName,
          )}
        />
        <button
          type="button"
          onClick={handleToggleOpen}
          disabled={disabled}
          aria-label={resolvedCalendarLabel}
          aria-expanded={open}
          aria-haspopup="dialog"
          data-testid={calendarButtonTestId}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          <Calendar className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {open && !disabled ? (
        <div
          role="dialog"
          aria-label={isDateOnly ? "Date picker" : "Date and time picker"}
          className={cn(
            "absolute z-50 w-72 rounded-2xl border-2 border-border bg-popover p-3 text-popover-foreground brutal-shadow-md",
            popoverPlacement === "top"
              ? "bottom-full mb-1.5"
              : "top-full mt-1.5",
            popoverAlign === "end" ? "right-0" : "left-0",
          )}
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="text-sm font-semibold">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">
            {WEEKDAY_LABELS.map((label) => (
              <span key={label} className="py-1">
                {label}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day) => {
              const inCurrentMonth = day.getMonth() === viewMonth;
              const dayDisabled = isDayDisabled(day);
              const isSelected =
                parsedValue !== null && isSameCalendarDay(day, parsedValue);
              const isToday = isSameCalendarDay(day, today);

              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  disabled={dayDisabled}
                  onClick={() => handleSelectDay(day)}
                  aria-label={day.toDateString()}
                  aria-pressed={isSelected}
                  className={cn(
                    "inline-flex h-8 w-full items-center justify-center rounded-md font-mono text-xs tabular-nums transition-colors",
                    dayDisabled
                      ? "cursor-not-allowed opacity-35 text-muted-foreground"
                      : "cursor-pointer hover:bg-muted",
                    !inCurrentMonth && !isSelected && "text-muted-foreground/60",
                    isToday &&
                      !isSelected &&
                      "border border-border font-semibold",
                    isSelected &&
                      "bg-default text-primary-foreground hover:bg-default/90 font-semibold",
                  )}
                >
                  {day.getDate()}
                </button>
              );
            })}
          </div>

          {!isDateOnly ? (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2.5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Time</span>
              </div>
              <div className="flex items-center gap-1 font-mono text-xs tabular-nums">
                <select
                  aria-label="Hour"
                  value={selectedHours}
                  onChange={(event) =>
                    handleTimeChange(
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
                    handleTimeChange(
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
          ) : null}

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              disabled={value.length === 0}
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
