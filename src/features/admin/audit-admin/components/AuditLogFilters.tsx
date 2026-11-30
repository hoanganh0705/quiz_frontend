"use client";

import type React from "react";
import { useCallback, useMemo, useState } from "react";

import { Filter } from "lucide-react";

import {
  DateTimeInput,
  formatDateInput,
  parseDateInput,
} from "@/components/primitives";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";

import { useAuditLogFilters } from "../hooks/useAuditLogFilters";
import { isValidActorId, isValidTargetId } from "../utils";

import type { AuditLogFilterField } from "../types";

const TARGET_TYPE_OPTIONS = [
  "user",
  "tournament",
  "tag",
  "category",
  "achievement",
  "comment",
  "review",
] as const;

const ALL_TARGETS_VALUE = "__all__";

interface DraftOverride {
  base: string;
  value: string;
}

function resolveDraftValue(
  override: DraftOverride | null,
  urlValue: string,
): string {
  return override !== null && override.base === urlValue
    ? override.value
    : urlValue;
}

export interface AuditLogFiltersProps {
  collapsed?: boolean;
}

export function AuditLogFilters({
  collapsed = false,
}: AuditLogFiltersProps): React.ReactElement {
  const { filters, hasActiveFilters, setFilter, resetFilters, getFilter } =
    useAuditLogFilters();

  const urlActorId = getFilter("actorId") ?? "";
  const urlTargetId = getFilter("targetId") ?? "";
  const urlFromDate = getFilter("from")?.split("T")[0] ?? "";
  const urlToDate = getFilter("to")?.split("T")[0] ?? "";

  const [actorIdOverride, setActorIdOverride] = useState<DraftOverride | null>(
    null,
  );
  const [targetIdOverride, setTargetIdOverride] =
    useState<DraftOverride | null>(null);
  const [fromOverride, setFromOverride] = useState<DraftOverride | null>(null);
  const [toOverride, setToOverride] = useState<DraftOverride | null>(null);

  const actorIdValue = resolveDraftValue(actorIdOverride, urlActorId);
  const targetIdValue = resolveDraftValue(targetIdOverride, urlTargetId);
  const fromValue = resolveDraftValue(fromOverride, urlFromDate);
  const toValue = resolveDraftValue(toOverride, urlToDate);

  const parsedFromDate = useMemo(() => parseDateInput(fromValue), [fromValue]);
  const parsedToDate = useMemo(() => parseDateInput(toValue), [toValue]);

  const actorIdInvalid =
    actorIdValue.trim().length > 0 && !isValidActorId(actorIdValue.trim());
  const targetIdInvalid =
    targetIdValue.trim().length > 0 && !isValidTargetId(targetIdValue.trim());
  const fromInvalid = fromValue.trim().length > 0 && parsedFromDate === null;
  const toInvalid = toValue.trim().length > 0 && parsedToDate === null;
  const rangeInvalid =
    parsedFromDate !== null &&
    parsedToDate !== null &&
    parsedFromDate.getTime() > parsedToDate.getTime();

  const handleActionChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setFilter("action", event.target.value || undefined);
    },
    [setFilter],
  );

  const handleTargetTypeChange = useCallback(
    (value: string) => {
      setFilter("targetType", value === ALL_TARGETS_VALUE ? undefined : value);
    },
    [setFilter],
  );

  const handleUuidInputChange = useCallback(
    (
      field: Extract<AuditLogFilterField, "actorId" | "targetId">,
      urlValue: string,
      setOverride: React.Dispatch<React.SetStateAction<DraftOverride | null>>,
      validator: (value: unknown) => boolean,
    ) =>
      (event: React.ChangeEvent<HTMLInputElement>) => {
        const next = event.target.value;
        const trimmed = next.trim();
        if (trimmed.length === 0) {
          setOverride(null);
          setFilter(field, undefined);
          return;
        }
        if (validator(trimmed)) {
          setOverride(null);
          setFilter(field, trimmed);
          return;
        }
        setOverride({ base: urlValue, value: next });
      },
    [setFilter],
  );

  const handleDateChange = useCallback(
    (
      field: Extract<AuditLogFilterField, "from" | "to">,
      suffix: "T00:00:00Z" | "T23:59:59Z",
      urlValue: string,
      setOverride: React.Dispatch<React.SetStateAction<DraftOverride | null>>,
    ) =>
      (next: string) => {
        const trimmed = next.trim();
        if (trimmed.length === 0) {
          setOverride(null);
          setFilter(field, undefined);
          return;
        }
        const parsed = parseDateInput(trimmed);
        if (parsed !== null) {
          const normalized = formatDateInput(parsed);
          setOverride(null);
          setFilter(field, `${normalized}${suffix}`);
          return;
        }
        setOverride({ base: urlValue, value: next });
      },
    [setFilter],
  );

  const handleResetAll = useCallback(() => {
    setActorIdOverride(null);
    setTargetIdOverride(null);
    setFromOverride(null);
    setToOverride(null);
    resetFilters();
  }, [resetFilters]);

  return (
    <div
      className="rounded-xl border border-border/80 bg-card p-4 sm:p-5 shadow-xs"
      data-testid="audit-log-filters"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter
            className="h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-foreground">Filters</h2>
        </div>
        {(hasActiveFilters ||
          actorIdOverride !== null ||
          targetIdOverride !== null ||
          fromOverride !== null ||
          toOverride !== null) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 text-xs font-medium text-primary hover:text-primary hover:bg-primary/10"
            onClick={handleResetAll}
            data-testid="audit-log-filters-reset"
          >
            Reset all
          </Button>
        )}
      </div>

      {!collapsed && (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Actor ID */}
          <div className="space-y-1.5">
            <Label
              htmlFor="audit-log-filter-actorId"
              className="text-xs font-medium text-muted-foreground"
            >
              Actor ID
            </Label>
            <Input
              id="audit-log-filter-actorId"
              type="text"
              value={actorIdValue}
              onChange={handleUuidInputChange(
                "actorId",
                urlActorId,
                setActorIdOverride,
                isValidActorId,
              )}
              placeholder="Paste actor UUID (optional)"
              aria-invalid={actorIdInvalid ? "true" : "false"}
              className="h-9 font-mono text-xs"
              data-testid="audit-log-filter-actorId"
            />
            {actorIdInvalid ? (
              <p className="text-[11px] text-destructive" role="alert">
                Enter a valid UUID to apply actor filter.
              </p>
            ) : null}
          </div>

          {/* Action */}
          <div className="space-y-1.5">
            <Label
              htmlFor="audit-log-filter-action"
              className="text-xs font-medium text-muted-foreground"
            >
              Action
            </Label>
            <Input
              id="audit-log-filter-action"
              type="text"
              value={getFilter("action") ?? ""}
              onChange={handleActionChange}
              placeholder="e.g. role.grant"
              className="h-9 font-mono text-xs"
              data-testid="audit-log-filter-action"
            />
          </div>

          {/* Target Type */}
          <div className="space-y-1.5">
            <Label
              htmlFor="audit-log-filter-targetType"
              className="text-xs font-medium text-muted-foreground"
            >
              Target type
            </Label>
            <Select
              value={getFilter("targetType") ?? ALL_TARGETS_VALUE}
              onValueChange={handleTargetTypeChange}
            >
              <SelectTrigger
                id="audit-log-filter-targetType"
                className="h-9 w-full text-xs"
                data-testid="audit-log-filter-targetType"
              >
                <SelectValue placeholder="All Targets" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_TARGETS_VALUE}>All Targets</SelectItem>
                {TARGET_TYPE_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt.charAt(0).toUpperCase() + opt.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Target ID */}
          <div className="space-y-1.5">
            <Label
              htmlFor="audit-log-filter-targetId"
              className="text-xs font-medium text-muted-foreground"
            >
              Target ID
            </Label>
            <Input
              id="audit-log-filter-targetId"
              type="text"
              value={targetIdValue}
              onChange={handleUuidInputChange(
                "targetId",
                urlTargetId,
                setTargetIdOverride,
                isValidTargetId,
              )}
              placeholder="Paste target UUID (optional)"
              aria-invalid={targetIdInvalid ? "true" : "false"}
              className="h-9 font-mono text-xs"
              data-testid="audit-log-filter-targetId"
            />
            {targetIdInvalid ? (
              <p className="text-[11px] text-destructive" role="alert">
                Enter a valid UUID to apply target filter.
              </p>
            ) : null}
          </div>

          {/* From date */}
          <div className="space-y-1.5">
            <Label
              htmlFor="audit-log-filter-from"
              className="text-xs font-medium text-muted-foreground"
            >
              From Date
            </Label>
            <DateTimeInput
              id="audit-log-filter-from"
              mode="date"
              value={fromValue}
              onChange={handleDateChange(
                "from",
                "T00:00:00Z",
                urlFromDate,
                setFromOverride,
              )}
              maxDateTime={parsedToDate ?? undefined}
              popoverAlign="start"
              ariaInvalid={fromInvalid ? "true" : "false"}
              inputTestId="audit-log-filter-from"
              calendarButtonTestId="audit-log-filter-from-calendar"
              calendarButtonLabel="Choose from date"
              inputClassName="h-9 text-xs"
            />
            {fromInvalid ? (
              <p className="text-[11px] text-destructive" role="alert">
                Use YYYY-MM-DD format.
              </p>
            ) : null}
          </div>

          {/* To date */}
          <div className="space-y-1.5">
            <Label
              htmlFor="audit-log-filter-to"
              className="text-xs font-medium text-muted-foreground"
            >
              To Date
            </Label>
            <DateTimeInput
              id="audit-log-filter-to"
              mode="date"
              value={toValue}
              onChange={handleDateChange(
                "to",
                "T23:59:59Z",
                urlToDate,
                setToOverride,
              )}
              minDateTime={parsedFromDate ?? undefined}
              popoverAlign="end"
              ariaInvalid={toInvalid || rangeInvalid ? "true" : "false"}
              inputTestId="audit-log-filter-to"
              calendarButtonTestId="audit-log-filter-to-calendar"
              calendarButtonLabel="Choose to date"
              inputClassName="h-9 text-xs"
            />
            {toInvalid ? (
              <p className="text-[11px] text-destructive" role="alert">
                Use YYYY-MM-DD format.
              </p>
            ) : rangeInvalid ? (
              <p className="text-[11px] text-destructive" role="alert">
                End date must be on or after start date.
              </p>
            ) : null}
          </div>
        </div>
      )}

      {/* Surface filter presence indicator */}
      {hasActiveFilters && (
        <p
          className="mt-3 font-mono text-xs text-muted-foreground"
          data-testid="audit-log-filters-active-count"
        >
          {Object.values(filters).filter(Boolean).length} filter(s) active
        </p>
      )}
    </div>
  );
}
