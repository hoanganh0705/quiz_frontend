"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search, X } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { listQuizzes } from "@/features/quizzes/services/quizzes.service";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

import BulkResultList from "./BulkResultList";

import type { BulkOperationResult } from "@/features/bookmarks/types";

interface SearchResult {
  quizId: string;
  quizTitle: string;
  quizSlug: string;
  quizImageUrl: string | null;
  isFeatured: boolean;
}

interface CollectionAddQuizzesDialogProps {
  open: boolean;

  onClose: () => void;

  onSuccess: (quizIds: string[], addedCount: number) => void;

  onAddQuizzes: (
    quizIds: string[],
  ) => Promise<{ results: BulkOperationResult[] }>;

  isAdding?: boolean;

  maxSelection?: number;
}

export default function CollectionAddQuizzesDialog({
  open,
  onClose,
  onSuccess,
  onAddQuizzes,
  isAdding = false,
  maxSelection = 100,
}: CollectionAddQuizzesDialogProps) {
  const toast = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const { debouncedValue: debouncedQuery } = useDebouncedValue(
    searchQuery.trim(),
    250,
  );

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedLabels, setSelectedLabels] = useState<Record<string, string>>(
    {},
  );

  const [results, setResults] = useState<BulkOperationResult[] | null>(null);
  const [showResults, setShowResults] = useState(false);

  const { data: searchResults = [], isFetching: isSearching } = useQuery<
    SearchResult[]
  >({
    queryKey: ["bookmarks", "add-quizzes-search", debouncedQuery],
    enabled: open && !showResults,
    staleTime: 30_000,
    queryFn: async ({ signal }) => {
      const response = await listQuizzes({
        q: debouncedQuery.length > 0 ? debouncedQuery : undefined,
        limit: 20,
        signal,
      });
      const items = response.data ?? [];
      return items
        .filter((item) => item.isHidden !== true)
        .map((item) => ({
          quizId: String(item.quizId),
          quizTitle: String(item.title),
          quizSlug: String(item.slug),
          quizImageUrl: typeof item.imageUrl === "string" ? item.imageUrl : null,
          isFeatured: item.isFeatured === true,
        }));
    },
  });

  const resetDialogState = useCallback(() => {
    setSearchQuery("");
    setSelectedIds(new Set());
    setSelectedLabels({});
    setResults(null);
    setShowResults(false);
  }, []);

  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      if (!isOpen) {
        resetDialogState();
        onClose();
      }
    },
    [onClose, resetDialogState],
  );

  const handleToggle = useCallback(
    (quizId: string, quizTitle?: string) => {
      setResults(null);
      setShowResults(false);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(quizId)) {
          next.delete(quizId);
        } else if (next.size < maxSelection) {
          next.add(quizId);
        }
        return next;
      });
      if (quizTitle) {
        setSelectedLabels((prev) => ({ ...prev, [quizId]: quizTitle }));
      }
    },
    [maxSelection],
  );

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      setResults(null);
      setShowResults(false);
      if (checked) {
        const allIds = new Set(selectedIds);
        const nextLabels: Record<string, string> = {};
        searchResults.forEach((r) => {
          if (allIds.size < maxSelection) {
            allIds.add(r.quizId);
            nextLabels[r.quizId] = r.quizTitle;
          }
        });
        setSelectedIds(allIds);
        setSelectedLabels((prev) => ({ ...prev, ...nextLabels }));
      } else {
        setSelectedIds((prev) => {
          const next = new Set(prev);
          searchResults.forEach((r) => next.delete(r.quizId));
          return next;
        });
      }
    },
    [searchResults, selectedIds, maxSelection],
  );

  const handleSubmit = useCallback(async () => {
    if (selectedIds.size === 0) return;

    const quizIds = Array.from(selectedIds);
    try {
      const response = await onAddQuizzes(quizIds);
      const addedCount = response.results.filter(
        (r) => r.status === "success",
      ).length;
      const failedItems = response.results.filter((r) => r.status !== "success");
      const isDuplicateFailure = (item: BulkOperationResult): boolean =>
        item.code === 409 ||
        String(item.code) === "BOOKMARK_ALREADY_EXISTS" ||
        (item.message ?? "").toLowerCase().includes("already");
      const nonDuplicateFailures = failedItems.filter(
        (item) => !isDuplicateFailure(item),
      );

      if (nonDuplicateFailures.length === 0) {
        if (addedCount > 0) {
          resetDialogState();
          onSuccess(quizIds, addedCount);
          if (failedItems.length > 0) {
            toast.info(
              "Some quizzes already saved",
              failedItems.length === 1
                ? "1 selected quiz was already in this collection."
                : `${failedItems.length} selected quizzes were already in this collection.`,
            );
          }
          return;
        }

        toast.info(
          "Already in collection",
          failedItems.length === 1
            ? "This quiz is already in this collection."
            : "All selected quizzes are already in this collection.",
        );
        return;
      }

      setResults(nonDuplicateFailures);
      setShowResults(true);

      if (addedCount > 0) {
        onSuccess(quizIds, addedCount);
      } else {
        toast.warning(
          "Couldn't add quizzes",
          "Review the items below and try again.",
        );
      }
    } catch (err) {
      pushErrorToast(toast, err, "Couldn't add quizzes");
    }
  }, [selectedIds, onAddQuizzes, onSuccess, resetDialogState, toast]);

  const handleRetry = useCallback(
    async (quizIds: string[]) => {
      try {
        const response = await onAddQuizzes(quizIds);
        setResults(response.results);

        const addedCount = response.results.filter(
          (r) => r.status === "success",
        ).length;
        if (addedCount > 0) {
          onSuccess(quizIds, addedCount);
        } else {
          toast.warning(
            "Retry did not add any quizzes",
            "Review the failed items below.",
          );
        }
      } catch (err) {
        pushErrorToast(toast, err, "Couldn't retry adding quizzes");
      }
    },
    [onAddQuizzes, onSuccess, toast],
  );

  const handleDismissResult = useCallback((index: number) => {
    setResults((prev) =>
      prev ? prev.filter((item) => item.index !== index) : prev,
    );
  }, []);

  const canSubmit =
    selectedIds.size > 0 && selectedIds.size <= maxSelection && !isAdding;

  const allSelected = useMemo(
    () =>
      searchResults.length > 0 &&
      searchResults.every((r) => selectedIds.has(r.quizId)),
    [searchResults, selectedIds],
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Add quizzes to collection</DialogTitle>
          <DialogDescription>
            Search for quizzes and add them to this collection. You can select
            up to {maxSelection} quizzes at once.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden space-y-4">
          {/* Search input */}
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              placeholder="Search quizzes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10"
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Results or bulk results */}
          {showResults && results ? (
            <BulkResultList
              results={results}
              labels={selectedLabels}
              onDismiss={handleDismissResult}
              onRetryFailed={handleRetry}
              isRetrying={isAdding}
            />
          ) : (
            <>
              {/* Selection counter */}
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {selectedIds.size} of {maxSelection} selected
                </span>
                {searchResults.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleSelectAll(!allSelected)}
                    className="text-sm text-primary hover:underline"
                  >
                    {allSelected ? "Deselect all" : "Select all"}
                  </button>
                )}
              </div>

              {/* Results list */}
              <ScrollArea className="h-72 -mx-6 px-6">
                {isSearching && searchResults.length === 0 ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2
                      className="h-6 w-6 animate-spin text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                ) : searchResults.length > 0 ? (
                  <div className="space-y-2 py-2">
                    {searchResults.map((result) => (
                      <div
                        key={result.quizId}
                        onClick={() =>
                          handleToggle(result.quizId, result.quizTitle)
                        }
                        className={`flex cursor-pointer items-center gap-3 p-3 rounded-lg border transition-colors ${
                          selectedIds.has(result.quizId)
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-muted-foreground/50"
                        }`}
                      >
                        <Checkbox
                          checked={selectedIds.has(result.quizId)}
                          onCheckedChange={() =>
                            handleToggle(result.quizId, result.quizTitle)
                          }
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Select ${result.quizTitle}`}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">
                            {result.quizTitle}
                          </p>
                        </div>
                        {result.isFeatured && (
                          <span className="text-xs bg-yellow-500 text-yellow-950 px-2 py-0.5 rounded">
                            Featured
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <Search
                      className="h-8 w-8 text-muted-foreground mb-2"
                      aria-hidden="true"
                    />
                    <p className="text-sm text-muted-foreground">
                      No quizzes found
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {debouncedQuery.length > 0
                        ? "Try a different search term"
                        : "Publish a quiz first to add it here"}
                    </p>
                  </div>
                )}
              </ScrollArea>
            </>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isAdding}
          >
            {showResults ? "Close" : "Cancel"}
          </Button>
          {!showResults && (
            <Button onClick={handleSubmit} disabled={!canSubmit}>
              {isAdding ? (
                <>
                  <Loader2
                    className="h-4 w-4 mr-2 animate-spin"
                    aria-hidden="true"
                  />
                  Adding...
                </>
              ) : (
                `Add ${selectedIds.size} ${selectedIds.size === 1 ? "quiz" : "quizzes"}`
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
