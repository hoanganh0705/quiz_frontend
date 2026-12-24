"use client";

import { useId } from "react";

import { Filter } from "lucide-react";

import { QUIZ_SORT_VALUES } from "@/features/quizzes/types/quiz-filter-params";

import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/Label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/RadioGroup";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/Sheet";

import {
  DIFFICULTY_LEVELS,
  DIFFICULTY_STYLES,
} from "@/shared/ui/DifficultyBadge";
import { cn } from "@/shared/utils/merge-class-names";

import type {
  QuizDifficultyFilter,
  QuizFilterUrlState,
  QuizSort,
} from "@/features/quizzes/types/quiz-filter-params";
import type { CategoryResponseDto } from "@/lib/api/generated/schemas";

export interface FilterBarProps {
  state: QuizFilterUrlState;
  categories: readonly Pick<CategoryResponseDto, "categoryId" | "name">[];
  onChange: (next: QuizFilterUrlState) => void;
  className?: string;
}

const DIFFICULTY_OPTIONS: Array<{
  value: QuizDifficultyFilter;
  label: string;
  id: string;
  dotColor?: string;
}> = [
  { value: "all", label: "All levels", id: "difficulty-all" },
  ...DIFFICULTY_LEVELS.map((level) => ({
    value: level,
    label: DIFFICULTY_STYLES[level].label,
    id: `difficulty-${level}`,
    dotColor: DIFFICULTY_STYLES[level].dot,
  })),
];

const SORT_LABELS: Record<QuizSort, string> = {
  newest: "Newest",
  popular: "Popular",
  top_rated: "Top rated",
  trending: "Trending",
};

const ALL_CATEGORIES_VALUE = "__all__";
const DEFAULT_SORT_VALUE = "__default__";

export function FilterBar({
  state,
  categories,
  onChange,
  className,
}: FilterBarProps): React.ReactElement {
  return (
    <div className={cn("w-full", className)} data-testid="filter-bar">
      {/* Desktop layout: visible at `md` and above */}
      <div className="hidden md:block" data-testid="filter-bar-desktop">
        <FilterBarContent
          state={state}
          categories={categories}
          onChange={onChange}
        />
      </div>
      {/* Mobile layout: Sheet via "Filters" button */}
      <div className="md:hidden" data-testid="filter-bar-mobile">
        <FilterBarMobileSheet
          state={state}
          categories={categories}
          onChange={onChange}
        />
      </div>
    </div>
  );
}

interface FilterBarContentProps {
  state: QuizFilterUrlState;
  categories: FilterBarProps["categories"];
  onChange: (next: QuizFilterUrlState) => void;
  className?: string;
}

function FilterBarContent({
  state,
  categories,
  onChange,
  className,
}: FilterBarContentProps): React.ReactElement {
  const idPrefix = useId();
  const categorySelectId = `${idPrefix}-category`;
  const sortSelectId = `${idPrefix}-sort`;

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      {/* Category dropdown */}
      <div className="flex flex-col gap-2">
        <Label
          htmlFor={categorySelectId}
          className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground"
        >
          Category
        </Label>
        <Select
          value={state.categoryId ?? ALL_CATEGORIES_VALUE}
          onValueChange={(value) => {
            onChange({
              ...state,
              categoryId: value === ALL_CATEGORIES_VALUE ? undefined : value,
            });
          }}
        >
          <SelectTrigger
            id={categorySelectId}
            className="h-10 bg-card"
            data-testid="filter-bar-category-trigger"
          >
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_CATEGORIES_VALUE}>All categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.categoryId} value={category.categoryId}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Sort dropdown */}
      <div className="flex flex-col gap-2">
        <Label
          htmlFor={sortSelectId}
          className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground"
        >
          Sort
        </Label>
        <Select
          value={state.sort ?? DEFAULT_SORT_VALUE}
          onValueChange={(value) => {
            onChange({
              ...state,
              sort:
                value === DEFAULT_SORT_VALUE ? undefined : (value as QuizSort),
            });
          }}
        >
          <SelectTrigger
            id={sortSelectId}
            className="h-10 bg-card"
            data-testid="filter-bar-sort-trigger"
          >
            <SelectValue placeholder="Default" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={DEFAULT_SORT_VALUE}>Default</SelectItem>
            {QUIZ_SORT_VALUES.map((sortValue) => (
              <SelectItem key={sortValue} value={sortValue}>
                {SORT_LABELS[sortValue]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Difficulty radio pills */}
      <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-1">
        <Label className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
          Difficulty
        </Label>
        <RadioGroup
          value={state.difficulty ?? "all"}
          onValueChange={(value) => {
            onChange({
              ...state,
              difficulty:
                value === "all"
                  ? undefined
                  : (value as "easy" | "medium" | "hard"),
            });
          }}
          aria-label="Filter by difficulty"
          className="flex flex-wrap items-center gap-2"
          data-testid="filter-bar-difficulty"
        >
          {DIFFICULTY_OPTIONS.map((option) => {
            const optionId = `${idPrefix}-${option.id}`;
            const isSelected = (state.difficulty ?? "all") === option.value;
            return (
              <div key={option.value} className="relative">
                <RadioGroupItem
                  value={option.value ?? "all"}
                  id={optionId}
                  className="sr-only"
                />
                <Label
                  htmlFor={optionId}
                  className={cn(
                    "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border-2 border-border px-3.5 text-xs font-extrabold transition-colors",
                    isSelected
                      ? "bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs"
                      : "bg-card text-foreground hover:bg-accent",
                  )}
                >
                  {option.dotColor ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "inline-block h-2.5 w-2.5 rounded-full border border-border shrink-0",
                        option.dotColor,
                      )}
                    />
                  ) : null}
                  <span>{option.label}</span>
                </Label>
              </div>
            );
          })}
        </RadioGroup>
      </div>

    </div>
  );
}

function FilterBarMobileSheet({
  state,
  categories,
  onChange,
}: FilterBarContentProps): React.ReactElement {
  const hasFilters = Boolean(
    state.categoryId ||
    state.sort ||
    (state.difficulty && state.difficulty !== "all"),
  );
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          data-testid="filter-bar-mobile-trigger"
          className="w-full"
        >
          <Filter className="mr-2 h-4 w-4" aria-hidden="true" />
          Filters
          {hasFilters ? (
            <span
              aria-hidden="true"
              className="ml-2 inline-flex h-2 w-2 rounded-full bg-brand"
            />
          ) : null}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-4">
          <FilterBarContent
            state={state}
            categories={categories}
            onChange={onChange}
          />
        </div>
        <div className="flex gap-2 border-t-2 border-border p-4">
          <Button
            variant="outline"
            disabled={!hasFilters}
            onClick={() => onChange({})}
            data-testid="filter-bar-mobile-clear"
            className="shrink-0 rounded-full"
          >
            Clear filters
          </Button>
          <SheetClose asChild>
            <Button className="flex-1 rounded-full" data-testid="filter-bar-mobile-apply">
              Done
            </Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
}
