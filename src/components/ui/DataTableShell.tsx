"use client";

import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

import { cn } from "@/shared/utils/merge-class-names";

import type * as React from "react";

export function DataTableContainer({
  className,
  ...props
}: React.ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "rounded-2xl border-2 border-border bg-card overflow-hidden brutal-shadow-md",
        className,
      )}
      {...props}
    />
  );
}

export function DataTableToolbar({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b-2 border-border bg-accent/55 px-4 py-3.5 sm:px-5",
        className,
      )}
      {...props}
    />
  );
}

export interface DataTableSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  placeholder: string;
  ariaLabel: string;
  clearAriaLabel?: string;
  className?: string;
}

export function DataTableSearchInput({
  value,
  onChange,
  onClear,
  placeholder,
  ariaLabel,
  clearAriaLabel = "Clear search",
  className,
}: DataTableSearchInputProps) {
  return (
    <div className={cn("relative w-full sm:max-w-xs", className)}>
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground"
        aria-hidden="true"
      />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="h-10 rounded-full pl-10 pr-9 bg-card"
      />
      {value.length > 0 ? (
        <button
          type="button"
          onClick={() => (onClear ? onClear() : onChange(""))}
          aria-label={clearAriaLabel}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

export interface DataTableFilterOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

export interface DataTableFilterPillsProps<T extends string> {
  options: readonly DataTableFilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  mode?: "group" | "tablist";
  className?: string;
}

export function DataTableFilterPills<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  mode = "group",
  className,
}: DataTableFilterPillsProps<T>) {
  const isTablist = mode === "tablist";

  return (
    <div
      role={isTablist ? "tablist" : "group"}
      aria-label={ariaLabel}
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      {options.map((option) => {
        const active = value === option.value;
        return (
          <Button
            key={option.value}
            type="button"
            variant={active ? "secondary" : "outline"}
            size="sm"
            role={isTablist ? "tab" : undefined}
            aria-selected={isTablist ? active : undefined}
            aria-pressed={isTablist ? undefined : active}
            onClick={() => onChange(option.value)}
            className="h-auto rounded-full px-3.5 py-1.5 text-xs font-extrabold"
          >
            {option.label}
          </Button>
        );
      })}
    </div>
  );
}

export type DataTableStatusTone =
  | "yellow"
  | "amber"
  | "emerald"
  | "cyan"
  | "blue"
  | "rose"
  | "muted";

const STATUS_PILL_TONES: Readonly<Record<DataTableStatusTone, string>> = {
  yellow: "border-border bg-brutal-yellow text-sidebar-accent-foreground",
  amber: "border-border bg-brutal-yellow-soft text-foreground",
  emerald:
    "border-border bg-emerald-400/35 text-emerald-950 dark:bg-emerald-500/25 dark:text-emerald-200",
  cyan: "border-border bg-accent text-foreground",
  blue: "border-border bg-brand text-brand-foreground",
  rose: "border-border bg-rose-400/30 text-rose-950 dark:bg-rose-500/25 dark:text-rose-200",
  muted: "border-border/50 bg-muted text-muted-foreground",
};

export interface DataTableStatusPillProps
  extends React.ComponentProps<"span"> {
  tone?: DataTableStatusTone;
}

export function DataTableStatusPill({
  tone = "cyan",
  className,
  ...props
}: DataTableStatusPillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border-2 px-3 py-0.5 font-mono text-xs font-extrabold whitespace-nowrap",
        STATUS_PILL_TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

export const DATA_TABLE_THEAD_ROW_CLASS =
  "border-b-2 border-border bg-accent/65 text-left text-xs font-extrabold text-foreground";

export const DATA_TABLE_TBODY_CLASS = "divide-y-2 divide-border/15";

export const DATA_TABLE_TR_CLASS = "transition-colors hover:bg-accent/35";
