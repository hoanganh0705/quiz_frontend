"use client";
import { useId } from "react";
import * as React from "react";

import { cn } from "@/shared/utils/merge-class-names";
import { QuizCardGrid } from "@/components/primitives/QuizCard/QuizCardGrid";
import type { QuizListItemDto } from "@/lib/api/generated/schemas";

export type QuizRailLayout = "scroller" | "grid";

export interface QuizRailProps<T = QuizListItemDto> {
  title: string;
  subtitle?: string;
  filter?: React.ReactNode;
  children?: React.ReactNode;
  /** Full-width loading, error, or empty state rendered outside the card grid/scroller. */
  statusContent?: React.ReactNode;
  layout?: QuizRailLayout;
  gridItems?: readonly T[];
  toQuiz?: (item: T) => QuizListItemDto;
  className?: string;
}

const SCROLLER_OUTER =
  "flex flex-row gap-4 overflow-x-auto snap-x snap-mandatory scroll-mt-16 scroll-px-2.5 pt-2 pb-4 px-2.5 -mx-2.5 scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";
const SCROLLER_CARD = "snap-start shrink-0 basis-[260px] sm:basis-[280px]";

function wrapChildrenInScroller(children: React.ReactNode): React.ReactElement {
  return (
    <>
      {React.Children.map(children, (child, index) => (
        <div
          key={index}
          className={SCROLLER_CARD}
          data-testid="quiz-rail-scroller-cell"
        >
          {child}
        </div>
      ))}
    </>
  );
}

export function QuizRail<T = QuizListItemDto>({
  title,
  subtitle,
  filter,
  children,
  statusContent,
  layout = "scroller",
  gridItems,
  toQuiz,
  className,
}: QuizRailProps<T>): React.ReactElement {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      data-testid="quiz-rail"
      data-layout={layout}
      className={cn("flex flex-col gap-4", className)}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 mb-1">
        <div className="flex flex-col gap-0.5">
          <h2
            id={headingId}
            className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground"
          >
            {title}
          </h2>
          {subtitle ? (
            <p className="text-sm sm:text-base text-muted-foreground">
              {subtitle}
            </p>
          ) : null}
        </div>
        {filter ? (
          <div data-testid="quiz-rail-filter-slot" className="shrink-0">
            {filter}
          </div>
        ) : null}
      </header>

      {statusContent ? (
        <div className="w-full" data-testid="quiz-rail-status">
          {statusContent}
        </div>
      ) : layout === "grid" ? (
        gridItems && gridItems.length > 0 ? (
          <QuizCardGrid<T> items={gridItems} toQuiz={toQuiz} />
        ) : (
          <div className="w-full" data-testid="quiz-rail-empty-slot">
            {children}
          </div>
        )
      ) : (
        <div className={SCROLLER_OUTER} data-testid="quiz-rail-scroller">
          {wrapChildrenInScroller(children)}
        </div>
      )}
    </section>
  );
}
