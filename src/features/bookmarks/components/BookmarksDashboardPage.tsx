"use client";

import { useCallback, useState } from "react";

import { FolderPlus } from "lucide-react";

import { getUserCopy, USER_COPY } from "@/lib/api/error-codes";
import { useToast } from "@/providers/ToastProvider";

import {
  useCollections,
  useCreateCollection,
  useDeleteCollection,
  useUpdateCollection,
} from "@/features/bookmarks/hooks";
import { useUser } from "@/features/users/store/user-store";
import { VipUpgradeDialog } from "@/features/vip";

import { Button } from "@/components/ui/Button";
import type { BookmarkCollection } from "@/features/bookmarks/types";
import CollectionGrid from "./CollectionGrid";
import EmptyBookmarks from "./EmptyBookmarks";
import CollectionCreateDialog from "./CollectionCreateDialog";
import CollectionRenameDialog from "./CollectionRenameDialog";
import CollectionDeleteConfirm from "./CollectionDeleteConfirm";
import { BookmarksSearchSection } from "./BookmarksSearchSection";
import type {
  CreateCollectionDto,
  UpdateCollectionDto,
} from "@/lib/api/generated/schemas";

const FREE_COLLECTION_LIMIT = 3;

const RATE_LIMIT_MESSAGE = "Slow down — try again in a minute";

const SERVER_ERROR_MESSAGE = "Something went wrong. Please try again.";

export default function BookmarksDashboardPage() {
  const toast = useToast();
  const user = useUser();
  const isVip = Boolean(user?.isVip);

  const {
    items: collections,
    isLoading,
    isLoadingMore,
    hasMore,
    loadMore,
  } = useCollections();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [vipUpgradeOpen, setVipUpgradeOpen] = useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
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
      if (code === "VIP_REQUIRED_COLLECTION_LIMIT") {
        setCreateDialogOpen(false);
        setVipUpgradeOpen(true);
        return;
      }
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
    async (data: CreateCollectionDto) => {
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

  const handleDelete = useCallback(async () => {
    if (!selectedCollection) return;
    await deleteMutation.remove(selectedCollection.collectionId);
  }, [selectedCollection, deleteMutation]);

  const handleRenameRequest = useCallback((collection: BookmarkCollection) => {
    setSelectedCollection(collection);
    setRenameDialogOpen(true);
  }, []);

  const handleDeleteRequest = useCallback((collection: BookmarkCollection) => {
    setSelectedCollection(collection);
    setDeleteDialogOpen(true);
  }, []);

  const handleOpenCreateDialog = useCallback(() => {
    if (!isVip && collections.length >= FREE_COLLECTION_LIMIT) {
      setVipUpgradeOpen(true);
      return;
    }
    setCreateDialogOpen(true);
  }, [collections.length, isVip]);

  const hasCollections = collections.length > 0;
  const isSearchingBookmarks = searchQuery.trim().length >= 2;

  return (
    <div className="flex flex-col gap-6">
      {/* Header with "New Collection" CTA */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Your Collections</h2>
          <p className="text-sm text-muted-foreground">
            {hasCollections ? (
              isVip ? (
                <>
                  <span className="font-mono tabular-nums">
                    {collections.length}
                  </span>{" "}
                  {collections.length === 1 ? "collection" : "collections"}
                </>
              ) : (
                <>
                  <span className="font-mono tabular-nums">
                    {collections.length} / {FREE_COLLECTION_LIMIT}
                  </span>{" "}
                  collections on Free plan
                </>
              )
            ) : (
              "Organize your bookmarks into collections"
            )}
          </p>
        </div>
        <Button
          onClick={handleOpenCreateDialog}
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

      {/* Collections Grid */}
      {!isSearchingBookmarks ? (
        hasCollections ? (
          <CollectionGrid
            collections={collections}
            isLoading={isLoading}
            isLoadingMore={isLoadingMore}
            hasMore={hasMore}
            onLoadMore={loadMore}
            onRename={handleRenameRequest}
            onDelete={handleDeleteRequest}
          />
        ) : !isLoading ? (
          <EmptyBookmarks
            type="no-collections"
            onCreateCollection={handleOpenCreateDialog}
          />
        ) : null
      ) : null}

      {/* Create Dialog */}
      <CollectionCreateDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSubmit={handleCreate}
        conflictError={createMutation.conflictError}
        isSubmitting={createMutation.isPending}
      />

      {/* VIP Upgrade Dialog for Free 3-collection cap */}
      <VipUpgradeDialog
        open={vipUpgradeOpen}
        onOpenChange={setVipUpgradeOpen}
        trigger="bookmark-collections"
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
