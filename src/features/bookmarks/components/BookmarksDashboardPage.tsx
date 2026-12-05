"use client";

import { useCallback, useEffect, useState } from "react";

import { FolderPlus } from "lucide-react";

import { getUserCopy, USER_COPY } from "@/lib/api/error-codes";
import { useToast } from "@/providers/ToastProvider";

import {
  useCollections,
  useCreateCollection,
  useDeleteCollection,
  useUpdateCollection,
} from "@/features/bookmarks/hooks";

import { Button } from "@/components/ui/Button";
import type { BookmarkCollection } from "@/features/bookmarks/types";
import CollectionGrid from "./CollectionGrid";
import EmptyBookmarks from "./EmptyBookmarks";
import CollectionCreateDialog from "./CollectionCreateDialog";
import CollectionRenameDialog from "./CollectionRenameDialog";
import CollectionDeleteConfirm from "./CollectionDeleteConfirm";
import CollectionColorPicker from "./CollectionColorPicker";
import { BookmarksSearchSection } from "./BookmarksSearchSection";
import { RecentBookmarksSection } from "./RecentBookmarksSection";
import type {
  CreateCollectionDto,
  UpdateCollectionDto,
} from "@/lib/api/generated/schemas";

const RATE_LIMIT_MESSAGE = "Slow down — try again in a minute";

const SERVER_ERROR_MESSAGE = "Something went wrong. Please try again.";

export default function BookmarksDashboardPage() {
  const toast = useToast();

  const {
    items: collections,
    isLoading,
    isLoadingMore,
    hasMore,
    loadMore,
    refresh,
  } = useCollections({ limit: 20 });

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [selectedCollection, setSelectedCollection] =
    useState<BookmarkCollection | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const handleMutationError = useCallback(
    (code: string, fallbackTitle: string) => {
      if (
        code === "RATE_LIMIT" ||
        code === "GLOBAL_RATE_LIMIT" ||
        code === "GLOBAL_RATE_LIMITED"
      ) {
        toast.warning("Too many requests", RATE_LIMIT_MESSAGE);
        return;
      }
      const body =
        code in USER_COPY ? getUserCopy(code).body : SERVER_ERROR_MESSAGE;
      toast.error(fallbackTitle, body);
    },
    [toast],
  );

  const createMutation = useCreateCollection({
    onSuccess: (collection) => {
      toast.success(
        "Collection created",
        `"${collection.name}" is ready to use.`,
      );
    },
    onError: (code) => {
      handleMutationError(code, "Couldn't create collection");
    },
  });

  const updateMutation = useUpdateCollection({
    onSuccess: (collection) => {
      toast.success(
        "Collection updated",
        `Changes to "${collection.name}" saved.`,
      );
    },
    onError: (code) => {
      handleMutationError(code, "Couldn't update collection");
    },
  });

  const deleteMutation = useDeleteCollection({
    onSuccess: () => {
      toast.success(
        "Collection deleted",
        "The collection has been permanently removed.",
      );
    },
    onError: (code) => {
      handleMutationError(code, "Couldn't delete collection");
    },
  });

  const handleCreate = useCallback(
    async (data: CreateCollectionDto & { color?: string }) => {
      await createMutation.create(data);
    },
    [createMutation],
  );

  const handleRename = useCallback(
    async (data: UpdateCollectionDto) => {
      if (!selectedCollection) return;
      await updateMutation.update(selectedCollection.collectionId, data);
    },
    [selectedCollection, updateMutation],
  );

  const handleColorChange = useCallback(
    async (color: string) => {
      if (!selectedCollection) return;
      await updateMutation.update(selectedCollection.collectionId, {
        color,
      } as UpdateCollectionDto);
      setColorPickerOpen(false);
    },
    [selectedCollection, updateMutation],
  );

  const handleDelete = useCallback(async () => {
    if (!selectedCollection) return;
    await deleteMutation.remove(selectedCollection.collectionId);
  }, [selectedCollection, deleteMutation]);

  const handleRenameRequest = useCallback((collection: BookmarkCollection) => {
    setSelectedCollection(collection);
    setRenameDialogOpen(true);
  }, []);

  const handleColorChangeRequest = useCallback(
    (collection: BookmarkCollection) => {
      setSelectedCollection(collection);
      setColorPickerOpen(true);
    },
    [],
  );

  const handleDeleteRequest = useCallback((collection: BookmarkCollection) => {
    setSelectedCollection(collection);
    setDeleteDialogOpen(true);
  }, []);

  const hasCollections = collections.length > 0;
  const isSearchingBookmarks = searchQuery.trim().length >= 2;

  return (
    <div className="flex flex-col gap-6">
      {/* Header with "New Collection" CTA */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Your Collections</h2>
          <p className="text-sm text-muted-foreground">
            {hasCollections
              ? `${collections.length} ${collections.length === 1 ? "collection" : "collections"}`
              : "Organize your bookmarks into collections"}
          </p>
        </div>
        <Button
          onClick={() => setCreateDialogOpen(true)}
          className="bg-brand hover:bg-brand-hover text-white"
        >
          <FolderPlus className="mr-2 h-4 w-4" aria-hidden="true" />
          New Collection
        </Button>
      </div>

      {/* Bookmark Search */}
      <BookmarksSearchSection
        query={searchQuery}
        onQueryChange={setSearchQuery}
      />

      {/* Recent Bookmarks & Collections Grid */}
      {!isSearchingBookmarks ? (
        <>
          <RecentBookmarksSection />

          {hasCollections ? (
            <CollectionGrid
              collections={collections}
              isLoading={isLoading}
              isLoadingMore={isLoadingMore}
              hasMore={hasMore}
              onLoadMore={loadMore}
              onRename={handleRenameRequest}
              onChangeColor={handleColorChangeRequest}
              onDelete={handleDeleteRequest}
            />
          ) : !isLoading ? (
            <EmptyBookmarks
              type="no-collections"
              onCreateCollection={() => setCreateDialogOpen(true)}
            />
          ) : null}
        </>
      ) : null}

      {/* Create Dialog */}
      <CollectionCreateDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSubmit={handleCreate}
        conflictError={createMutation.conflictError}
        isSubmitting={createMutation.isPending}
      />

      {/* Rename Dialog */}
      {selectedCollection && (
        <CollectionRenameDialog
          open={renameDialogOpen}
          onOpenChange={(open) => {
            setRenameDialogOpen(open);
            if (!open) setSelectedCollection(null);
          }}
          collection={selectedCollection}
          existingCollections={collections}
          onSubmit={handleRename}
          conflictError={updateMutation.conflictError}
          isSubmitting={updateMutation.isPending}
        />
      )}

      {/* Color Picker Dialog */}
      {selectedCollection && (
        <ColorPickerDialog
          open={colorPickerOpen}
          onOpenChange={(open) => {
            setColorPickerOpen(open);
            if (!open) setSelectedCollection(null);
          }}
          collection={selectedCollection}
          onColorChange={handleColorChange}
          isSubmitting={updateMutation.isPending}
        />
      )}

      {/* Delete Confirm Dialog */}
      {selectedCollection && (
        <CollectionDeleteConfirm
          open={deleteDialogOpen}
          onClose={() => {
            setDeleteDialogOpen(false);
            setSelectedCollection(null);
          }}
          collection={selectedCollection}
          onConfirm={handleDelete}
          isDeleting={deleteMutation.isPending}
        />
      )}
    </div>
  );
}

interface ColorPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collection: BookmarkCollection;
  onColorChange: (color: string) => Promise<void>;
  isSubmitting: boolean;
}

function ColorPickerDialog({
  open,
  onOpenChange,
  collection,
  onColorChange,
  isSubmitting,
}: ColorPickerDialogProps) {
  const [selectedColor, setSelectedColor] = useState(
    collection.color ?? "#3b82f6",
  );

  useEffect(() => {
    if (open) {
      setSelectedColor(collection.color ?? "#3b82f6");
    }
  }, [open, collection.color]);

  const handleSave = async () => {
    await onColorChange(selectedColor);
    onOpenChange(false);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center ${
        open ? "block" : "hidden"
      }`}
      onClick={() => onOpenChange(false)}
    >
      <div className="fixed inset-0 bg-black/50" />
      <div
        className="relative bg-background rounded-lg shadow-lg p-6 w-full max-w-sm mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold mb-4">
          Change color for "{collection.name}"
        </h3>
        <div className="mb-6">
          <CollectionColorPicker
            value={selectedColor}
            onChange={setSelectedColor}
            disabled={isSubmitting}
          />
        </div>
        <div className="flex gap-3 justify-end">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSubmitting}
            className="bg-brand hover:bg-brand-hover text-white"
          >
            {isSubmitting ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    </div>
  );
}
