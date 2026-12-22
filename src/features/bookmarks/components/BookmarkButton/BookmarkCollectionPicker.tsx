"use client";

import { useCallback, useState } from "react";
import type { FormEvent, MouseEvent, ReactNode } from "react";

import { FolderPlus, Loader2 } from "lucide-react";

import { useBookmarkCollections } from "@/features/bookmarks/hooks/use-bookmark-collections";
import { useQuizBookmarkCollections } from "@/features/bookmarks/hooks/useQuizBookmarkCollections";

import { Button } from "@/components/ui/Button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { Input } from "@/components/ui/Input";

export interface BookmarkCollectionPickerProps {
  quizId: string;
  trigger: ReactNode;
  disabled?: boolean;
}

export function BookmarkCollectionPicker({
  quizId,
  trigger,
  disabled = false,
}: BookmarkCollectionPickerProps): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");

  const { collections, isLoading: collectionsLoading } =
    useBookmarkCollections();

  const {
    memberCollectionIds,
    isLoadingStatus,
    togglingCollectionId,
    isCreatingAndSaving,
    toggleCollection,
    createAndBookmark,
  } = useQuizBookmarkCollections({
    quizId,
    enabled: open,
  });

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (disabled && nextOpen) return;
      setOpen(nextOpen);
      if (!nextOpen) {
        setIsAddingNew(false);
        setNewCollectionName("");
      }
    },
    [disabled],
  );

  const handleCreateSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      event.stopPropagation();
      const created = await createAndBookmark(newCollectionName);
      if (created) {
        setNewCollectionName("");
        setIsAddingNew(false);
      }
    },
    [createAndBookmark, newCollectionName],
  );

  const stopCardNavigation = useCallback((event: MouseEvent) => {
    event.stopPropagation();
  }, []);

  const isLoading = collectionsLoading || isLoadingStatus;
  const showCreateForm =
    !isLoading && (isAddingNew || collections.length === 0);

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger asChild disabled={disabled}>
        {trigger}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className="w-64"
        onClick={stopCardNavigation}
        data-testid="bookmark-collection-picker"
      >
        <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground">
          Save to collection
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {isLoading ? (
          <div
            className="flex items-center gap-2 px-2.5 py-4 text-xs text-muted-foreground"
            role="status"
            aria-live="polite"
            data-testid="bookmark-picker-loading"
          >
            <Loader2
              className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            <span>Loading collections…</span>
          </div>
        ) : collections.length === 0 ? (
          <p
            className="px-2.5 py-2 text-xs text-muted-foreground"
            data-testid="bookmark-picker-empty"
          >
            No collections yet. Create one below to save this quiz.
          </p>
        ) : (
          <div
            className="max-h-56 overflow-y-auto"
            data-testid="bookmark-picker-list"
          >
            {collections.map((collection) => {
              const isChecked = memberCollectionIds.has(
                collection.collectionId,
              );
              const isToggling =
                togglingCollectionId === collection.collectionId;
              const isBusy =
                togglingCollectionId !== null || isCreatingAndSaving;

              return (
                <DropdownMenuCheckboxItem
                  key={collection.collectionId}
                  checked={isChecked}
                  disabled={isBusy}
                  onSelect={(event) => {
                    event.preventDefault();
                    void toggleCollection({
                      collectionId: collection.collectionId,
                      name: collection.name,
                    });
                  }}
                  className="cursor-pointer rounded-lg py-2 pr-2.5"
                  data-testid={`bookmark-picker-item-${collection.collectionId}`}
                >
                  <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                    <span className="truncate text-sm">{collection.name}</span>
                    {isToggling ? (
                      <Loader2
                        className="h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                        {collection.quizCount}
                      </span>
                    )}
                  </span>
                </DropdownMenuCheckboxItem>
              );
            })}
          </div>
        )}

        <DropdownMenuSeparator />

        {showCreateForm ? (
          <form
            onSubmit={(event) => void handleCreateSubmit(event)}
            className="space-y-2 p-2"
            data-testid="bookmark-picker-create-form"
          >
            <Input
              type="text"
              value={newCollectionName}
              onChange={(event) => setNewCollectionName(event.target.value)}
              onKeyDown={(event) => event.stopPropagation()}
              placeholder="New collection name"
              maxLength={60}
              disabled={isCreatingAndSaving}
              autoFocus
              aria-label="New collection name"
              className="h-8 text-sm"
              data-testid="bookmark-picker-create-input"
            />
            <div className="flex items-center justify-end gap-1.5">
              {collections.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  disabled={isCreatingAndSaving}
                  onClick={() => {
                    setIsAddingNew(false);
                    setNewCollectionName("");
                  }}
                >
                  Cancel
                </Button>
              )}
              <Button
                type="submit"
                size="sm"
                className="h-7 px-2.5 text-xs"
                disabled={
                  isCreatingAndSaving || newCollectionName.trim().length === 0
                }
                data-testid="bookmark-picker-create-submit"
              >
                {isCreatingAndSaving ? (
                  <>
                    <Loader2
                      className="mr-1.5 h-3 w-3 animate-spin"
                      aria-hidden="true"
                    />
                    Saving…
                  </>
                ) : (
                  "Create & save"
                )}
              </Button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsAddingNew(true)}
            disabled={togglingCollectionId !== null || isCreatingAndSaving}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
            data-testid="bookmark-picker-new-button"
          >
            <FolderPlus
              className="h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <span>New collection</span>
          </button>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
