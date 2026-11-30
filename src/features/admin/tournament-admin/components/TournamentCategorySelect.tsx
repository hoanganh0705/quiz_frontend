"use client";

import type React from "react";
import { useMemo } from "react";

import { useCategoryAdminList } from "@/features/admin/category-admin/hooks/useCategoryAdminList";

import { Label } from "@/components/ui/Label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";

const NONE_CATEGORY_VALUE = "__none__";

export interface TournamentCategorySelectProps {
  id: string;
  value: string;
  onChange: (categoryId: string) => void;
  disabled?: boolean;
  fallbackLabel?: string | null;
  errorMessage?: string;
  errorId?: string;
  testId?: string;
  errorTestId?: string;
}

export function TournamentCategorySelect({
  id,
  value,
  onChange,
  disabled = false,
  fallbackLabel,
  errorMessage,
  errorId,
  testId,
  errorTestId,
}: TournamentCategorySelectProps): React.ReactElement {
  const { active, isLoading, error, mutate } = useCategoryAdminList();

  const sortedCategories = useMemo(
    () => [...active].sort((a, b) => a.name.localeCompare(b.name)),
    [active],
  );

  const hasMissingSelected =
    value.length > 0 &&
    !sortedCategories.some((category) => category.categoryId === value);

  const selectValue = value.length > 0 ? value : NONE_CATEGORY_VALUE;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Category</Label>
      <Select
        value={selectValue}
        onValueChange={(nextValue) =>
          onChange(nextValue === NONE_CATEGORY_VALUE ? "" : nextValue)
        }
        disabled={disabled}
      >
        <SelectTrigger
          id={id}
          className="w-full"
          aria-invalid={errorMessage !== undefined ? "true" : "false"}
          aria-describedby={errorMessage !== undefined ? errorId : undefined}
          data-testid={testId}
        >
          <SelectValue
            placeholder={
              isLoading ? "Loading categories…" : "Select a category (optional)"
            }
          />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE_CATEGORY_VALUE}>
            None (No category)
          </SelectItem>
          {hasMissingSelected ? (
            <SelectItem value={value}>
              {fallbackLabel && fallbackLabel.trim().length > 0
                ? fallbackLabel
                : "Current category"}
            </SelectItem>
          ) : null}
          {isLoading && sortedCategories.length === 0 ? (
            <SelectItem value="__loading__" disabled>
              Loading categories…
            </SelectItem>
          ) : null}
          {sortedCategories.map((category) => (
            <SelectItem key={category.categoryId} value={category.categoryId}>
              {category.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error !== null ? (
        <p className="text-xs text-muted-foreground">
          Could not load categories.{" "}
          <button
            type="button"
            onClick={mutate}
            className="underline underline-offset-2 hover:text-foreground cursor-pointer"
          >
            Retry
          </button>
        </p>
      ) : null}
      {errorMessage !== undefined ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs text-destructive"
          data-testid={errorTestId}
        >
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
