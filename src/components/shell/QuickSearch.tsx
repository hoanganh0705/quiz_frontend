"use client";

import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, FileText, Keyboard, Layers, Search } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { listCategories } from "@/features/categories/services";
import { listQuizzes } from "@/features/quizzes/services/quizzes.service";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";

import { useKeyboardShortcut } from "@/shared/hooks/use-keyboard-shortcut";
import { useLocalStorage } from "@/shared/hooks/use-local-storage";
import { sidebarItems } from "@/shared/layout/constants";

import type { LucideIcon } from "lucide-react";
import type {
  CategoryResponseDto,
  QuizListItemDto,
} from "@/lib/api/generated/schemas";

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  type: "page" | "category" | "quiz";
  icon: LucideIcon;
}

const RESULT_GROUP_ORDER = [
  { type: "page", label: "Pages" },
  { type: "category", label: "Categories" },
  { type: "quiz", label: "Quizzes" },
] as const;

const QUICK_SEARCH_STALE_MS = 5 * 60_000;

const ResultItem = memo(function ResultItem({
  result,
  isActive,
  onSelect,
  onHover,
}: {
  result: SearchResult;
  isActive: boolean;
  onSelect: (href: string, title: string) => void;
  onHover: () => void;
}) {
  const typeIcon = {
    page: (
      <ArrowRight
        className="h-4 w-4 text-muted-foreground"
        aria-hidden="true"
      />
    ),
    category: (
      <Layers className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
    ),
    quiz: (
      <FileText className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
    ),
  };

  const LeadingIcon = result.icon;

  return (
    <button
      id={`result-${result.id}`}
      type="button"
      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl border-2 border-border brutal-shadow-xs text-left transition-colors ${
        isActive
          ? "bg-brutal-yellow text-sidebar-accent-foreground font-bold"
          : "bg-card text-foreground hover:bg-accent"
      }`}
      onClick={() => onSelect(result.href, result.title)}
      onMouseEnter={onHover}
      role="option"
      aria-selected={isActive}
    >
      <LeadingIcon
        className="h-4 w-4 shrink-0 stroke-[2.25]"
        aria-hidden="true"
      />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-bold truncate">{result.title}</div>
        <div className="text-xs text-muted-foreground truncate">
          {result.subtitle}
        </div>
      </div>
      {typeIcon[result.type]}
    </button>
  );
});

export function QuickSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentQueries, setRecentQueries] = useLocalStorage<string[]>(
    "quick_search_recent",
    [],
  );
  const router = useRouter();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notifiedErrorRef = useRef(false);

  const {
    data: categoriesData,
    isError: isCategoriesError,
    error: categoriesError,
  } = useQuery({
    queryKey: ["quick-search", "categories"],
    queryFn: () => listCategories({ limit: 50 }),
    enabled: open,
    staleTime: QUICK_SEARCH_STALE_MS,
  });

  const {
    data: quizzesData,
    isError: isQuizzesError,
    error: quizzesError,
  } = useQuery({
    queryKey: ["quick-search", "quizzes"],
    queryFn: () => listQuizzes({ limit: 100 }),
    enabled: open,
    staleTime: QUICK_SEARCH_STALE_MS,
  });

  const hasLoadError = isCategoriesError || isQuizzesError;
  const firstLoadError = categoriesError ?? quizzesError;

  useEffect(() => {
    if (!open) {
      notifiedErrorRef.current = false;
      return;
    }
    if (hasLoadError && firstLoadError && !notifiedErrorRef.current) {
      notifiedErrorRef.current = true;
      pushErrorToast(
        toast,
        firstLoadError,
        "Couldn't load search suggestions",
      );
    }
  }, [open, hasLoadError, firstLoadError, toast]);

  const categories = useMemo<CategoryResponseDto[]>(
    () => (Array.isArray(categoriesData?.data) ? categoriesData.data : []),
    [categoriesData],
  );

  const quizzes = useMemo<QuizListItemDto[]>(
    () => (Array.isArray(quizzesData?.data) ? quizzesData.data : []),
    [quizzesData],
  );

  useKeyboardShortcut(
    "k",
    useCallback(() => setOpen((prev) => !prev), []),
    { meta: true },
  );

  useEffect(() => {
    let lastOpen = 0;
    const handler = () => {
      const now = Date.now();
      if (now - lastOpen < 200) return;
      lastOpen = now;
      setOpen(true);
    };
    window.addEventListener("quick-search:open", handler);
    return () => window.removeEventListener("quick-search:open", handler);
  }, []);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  const allItems = useMemo<SearchResult[]>(() => {
    const pages: SearchResult[] = sidebarItems.map((item) => ({
      id: `page-${item.href}`,
      title: item.label,
      subtitle: `Go to ${item.label}`,
      href: item.href,
      type: "page" as const,
      icon: item.icon,
    }));

    const cats: SearchResult[] = categories
      .filter((c) => c.slug)
      .map((cat) => ({
        id: `cat-${cat.categoryId}`,
        title: cat.name,
        subtitle: cat.description ?? "Browse this category",
        href: `/categories/${cat.slug}`,
        type: "category" as const,
        icon: Layers,
      }));

    const quizItems: SearchResult[] = quizzes.map((quiz) => ({
      id: `quiz-${quiz.quizId}`,
      title: quiz.title,
      subtitle: quiz.description ?? quiz.title,
      href: `/quizzes/${quiz.slug}`,
      type: "quiz" as const,
      icon: BookOpen,
    }));

    const shortcuts: SearchResult[] = [
      {
        id: "shortcuts-help",
        title: "Keyboard Shortcuts",
        subtitle: "View all keyboard shortcuts",
        href: "#shortcuts",
        type: "page" as const,
        icon: Keyboard,
      },
    ];

    return [...pages, ...cats, ...quizItems, ...shortcuts];
  }, [categories, quizzes]);

  const matchedResults = useMemo(() => {
    if (!query.trim()) {
      const defaultItems = allItems.filter(
        (item) => item.type === "page" || item.id === "shortcuts-help",
      );

      const recentItems = recentQueries
        .map((recentQuery) =>
          allItems.find(
            (item) => item.title.toLowerCase() === recentQuery.toLowerCase(),
          ),
        )
        .filter((item): item is SearchResult => Boolean(item));

      const seenIds = new Set<string>();
      return [...recentItems, ...defaultItems]
        .filter((item) => {
          if (seenIds.has(item.id)) return false;
          seenIds.add(item.id);
          return true;
        })
        .slice(0, 10);
    }

    const lowerQuery = query.toLowerCase();

    const scoreItem = (item: SearchResult) => {
      const title = item.title.toLowerCase();
      const subtitle = item.subtitle.toLowerCase();

      if (title === lowerQuery) return 5;
      if (title.startsWith(lowerQuery)) return 4;
      if (title.includes(lowerQuery)) return 3;
      if (subtitle.startsWith(lowerQuery)) return 2;
      if (subtitle.includes(lowerQuery)) return 1;
      return 0;
    };

    return allItems
      .map((item) => ({ item, score: scoreItem(item) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ item }) => item)
      .slice(0, 10);
  }, [query, allItems, recentQueries]);

  const { groupedSections, orderedResults } = useMemo(() => {
    const sections: Array<{
      type: SearchResult["type"];
      label: string;
      items: Array<{ result: SearchResult; index: number }>;
    }> = [];
    const flat: SearchResult[] = [];

    for (const group of RESULT_GROUP_ORDER) {
      const groupItems = matchedResults.filter((r) => r.type === group.type);
      if (groupItems.length === 0) continue;
      sections.push({
        type: group.type,
        label: group.label,
        items: groupItems.map((result) => {
          const index = flat.length;
          flat.push(result);
          return { result, index };
        }),
      });
    }

    return { groupedSections: sections, orderedResults: flat };
  }, [matchedResults]);

  const clampedActiveIndex = useMemo(() => {
    if (orderedResults.length === 0) return 0;
    return Math.min(activeIndex, orderedResults.length - 1);
  }, [activeIndex, orderedResults.length]);

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen);
    if (focusTimerRef.current !== null) {
      clearTimeout(focusTimerRef.current);
      focusTimerRef.current = null;
    }
    if (nextOpen) {
      setQuery("");
      setActiveIndex(0);
      focusTimerRef.current = setTimeout(() => {
        focusTimerRef.current = null;
        inputRef.current?.focus();
      }, 50);
    }
  }, []);

  useEffect(() => {
    if (listRef.current) {
      const activeElement = listRef.current.querySelector(
        '[aria-selected="true"]',
      );
      activeElement?.scrollIntoView({ block: "nearest" });
    }
  }, [clampedActiveIndex]);

  const handleSelect = useCallback(
    (href: string, selectedTitle?: string) => {
      if (selectedTitle) {
        setRecentQueries((prev) =>
          [
            selectedTitle,
            ...prev.filter(
              (recentTitle) =>
                recentTitle.toLowerCase() !== selectedTitle.toLowerCase(),
            ),
          ].slice(0, 5),
        );
      }

      setOpen(false);
      if (href === "#shortcuts") {
        window.dispatchEvent(new CustomEvent("open-shortcuts-modal"));
        return;
      }
      router.push(href);
    },
    [router, setRecentQueries],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (orderedResults.length === 0) return;
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setActiveIndex((prev) =>
            prev < orderedResults.length - 1 ? prev + 1 : 0,
          );
          break;
        case "ArrowUp":
          e.preventDefault();
          setActiveIndex((prev) =>
            prev > 0 ? prev - 1 : orderedResults.length - 1,
          );
          break;
        case "Enter":
          e.preventDefault();
          if (orderedResults[clampedActiveIndex]) {
            handleSelect(
              orderedResults[clampedActiveIndex].href,
              orderedResults[clampedActiveIndex].title,
            );
          }
          break;
      }
    },
    [orderedResults, clampedActiveIndex, handleSelect],
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="sm:max-w-lg p-0 gap-0 overflow-hidden"
        showCloseButton={false}
        onKeyDown={handleKeyDown}
      >
        <DialogTitle className="sr-only">Quick Search</DialogTitle>
        <DialogDescription className="sr-only">
          Search across pages, quizzes, and categories. Use the arrow keys to
          navigate results and Enter to open the highlighted item.
        </DialogDescription>

        <div className="flex items-center gap-2 border-b-2 border-border bg-background px-3.5">
          <Search
            className="h-4 w-4 text-foreground shrink-0"
            aria-hidden="true"
          />
          <Input
            ref={inputRef}
            type="text"
            placeholder="Search pages, quizzes, categories…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            className="border-0 bg-transparent shadow-none focus-visible:shadow-none focus-visible:ring-0 h-12 text-sm placeholder:text-muted-foreground"
            aria-label="Quick search"
            aria-controls="quick-search-results"
            aria-activedescendant={
              orderedResults[clampedActiveIndex]
                ? `result-${orderedResults[clampedActiveIndex].id}`
                : undefined
            }
          />
          <kbd className="hidden sm:inline-flex items-center gap-1 rounded-full border-2 border-border bg-brutal-yellow-soft px-2 py-0.5 font-mono text-[10px] font-bold text-foreground">
            ESC
          </kbd>
        </div>

        <div
          ref={listRef}
          id="quick-search-results"
          role="listbox"
          aria-label="Search results"
          className="max-h-72 overflow-y-auto p-2"
        >
          {orderedResults.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground space-y-1">
              <p>No results found for &ldquo;{query}&rdquo;</p>
              {hasLoadError ? (
                <p className="text-xs text-destructive">
                  Some quizzes or categories couldn&apos;t be loaded right now.
                </p>
              ) : null}
            </div>
          ) : (
            <>
              {groupedSections.map((section) => (
                <div key={section.type} className="space-y-1.5 mb-3 last:mb-0">
                  <div className="px-2 py-1 text-xs font-bold text-muted-foreground">
                    {section.label}
                  </div>
                  <div className="space-y-2">
                    {section.items.map(({ result, index }) => (
                      <ResultItem
                        key={result.id}
                        result={result}
                        isActive={index === clampedActiveIndex}
                        onSelect={handleSelect}
                        onHover={() => setActiveIndex(index)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t-2 border-border bg-muted/60 px-3.5 py-2.5 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[10px]">
                ↑↓
              </kbd>
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[10px]">
                ↵
              </kbd>
              select
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[10px]">
                esc
              </kbd>
              close
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Keyboard className="h-3 w-3" aria-hidden="true" />
            <span>Quick Search</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
