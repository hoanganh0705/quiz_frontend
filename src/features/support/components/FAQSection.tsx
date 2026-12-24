"use client";

import { useMemo, useState } from "react";

import { Search, X } from "lucide-react";

import { isSupportCategoryId } from "@/features/support/constants/categories";
import { useSupportFaqs } from "@/features/support/hooks/useSupportFaqs";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/Accordion";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextSkeleton } from "@/components/ui/loading-states/Skeletons";

export function FAQSection({ category }: { category?: string }) {
  const [searchQuery, setSearchQuery] = useState("");
  const { data: categories = [], isLoading, error, refetch } = useSupportFaqs();

  const filteredFaqs = useMemo(() => {
    const targetCategory =
      category && isSupportCategoryId(category) ? category : "";

    const byCategory = targetCategory
      ? categories.filter((c) => c.id === targetCategory).flatMap((c) => c.faqs)
      : categories.flatMap((c) => c.faqs);

    if (!searchQuery.trim()) return byCategory;

    const query = searchQuery.toLowerCase();
    return byCategory.filter(
      (faq) =>
        faq.question.toLowerCase().includes(query) ||
        faq.answer.toLowerCase().includes(query),
    );
  }, [categories, category, searchQuery]);

  return (
    <div className="overflow-hidden rounded-2xl border-2 border-border bg-card brutal-shadow-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-border bg-accent/45 px-6 py-5 sm:px-8">
        <h2 className="min-w-0 font-display text-2xl font-extrabold tracking-tight text-foreground">
          Frequently Asked Questions
        </h2>
        <div className="relative w-full sm:w-64 xl:w-80 shrink-0">
          <label htmlFor="faq-search" className="sr-only">
            Search FAQs
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground h-4 w-4"
            aria-hidden="true"
          />
          <Input
            id="faq-search"
            aria-label="Search FAQs"
            placeholder="Search FAQs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10 rounded-full bg-card pl-10 pr-9 text-foreground placeholder:text-muted-foreground"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="p-6 sm:p-8">
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border-2 border-border/30 bg-muted/20 p-5 space-y-3"
              >
                <TextSkeleton lines={1} />
                <TextSkeleton lines={2} />
              </div>
            ))}
          </div>
        ) : null}

        {error ? (
          <div className="space-y-4 py-12 text-center" role="alert">
            <p className="text-destructive text-sm font-bold">
              Failed to load FAQs. Please try again.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => void refetch()}
            >
              Retry
            </Button>
          </div>
        ) : null}

        {!isLoading && !error && filteredFaqs.length > 0 ? (
          <Accordion
            type="single"
            collapsible
            className="divide-y-2 divide-border/15"
          >
            {filteredFaqs.map((faq) => (
              <AccordionItem
                key={faq.id}
                value={faq.id}
                className="border-0 bg-transparent"
              >
                <AccordionTrigger className="px-2 py-4 text-left hover:no-underline group rounded-xl hover:bg-accent/30 transition-colors">
                  <span className="text-base font-bold text-foreground transition-colors group-hover:text-brand">
                    {faq.question}
                  </span>
                </AccordionTrigger>
                <AccordionContent className="px-2 pb-5 pt-1 text-sm text-muted-foreground leading-relaxed">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : null}

        {!isLoading && !error && filteredFaqs.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-sm font-medium">
              No FAQs found matching your search.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
