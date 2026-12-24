"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { FolderTree, PencilIcon, RotateCcwIcon, Trash2Icon } from "lucide-react";

import { useToast } from "@/providers/ToastProvider";

import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import { usePermission } from "@/features/admin/hooks";

import { Button } from "@/components/ui/Button";
import {
  DataTableFilterPills,
  DataTableSearchInput,
  DataTableStatusPill,
  DataTableToolbar,
} from "@/components/ui/DataTableShell";
import { EmptyState } from "@/components/ui/EmptyState";

import {
  formatShortDate as formatDate,
  formatTimestamp as formatDateTime,
} from "@/shared/utils/date-utils";

import { useCategoryAdminList } from "../hooks/useCategoryAdminList";
import { CategoryAdminSkeleton } from "./CategoryAdminSkeleton";
import { CategoryDeleteConfirmDialog } from "./CategoryDeleteConfirmDialog";
import { CategoryEditDialog } from "./CategoryEditDialog";
import { CategoryRestoreDialog } from "./CategoryRestoreDialog";

import type {
  CategoryDto,
  CategoryListItem,
  DeletedCategoryListItem,
} from "../category-types";

export interface CategoryAdminListProps {
  onAddCategory?: () => void;
}

type ActiveCategoryListItem = CategoryListItem;
type SoftDeletedCategoryListItem = DeletedCategoryListItem;

const TAB_ACTIVE = "active";
const TAB_DELETED = "deleted";
const DEFAULT_TAB = TAB_ACTIVE;

function truncate(text: string | null | undefined, max = 80): string {
  if (!text) return "";
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

function ActiveCategoryCard({
  category,
  onEdit,
  onDelete,
}: {
  category: ActiveCategoryListItem;
  onEdit: (category: CategoryListItem) => void;
  onDelete: (category: CategoryListItem) => void;
}) {
  const canUpdate = usePermission("category_update").hasPermission;
  const canDelete = usePermission("category_delete").hasPermission;

  return (
    <div className="flex flex-col justify-between h-full min-h-[156px] rounded-2xl border-2 border-border bg-card p-5 brutal-shadow-sm transition-colors hover:bg-accent/35">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className="font-display font-extrabold text-base text-foreground truncate"
            title={category.name}
          >
            {category.name}
          </span>
          <DataTableStatusPill tone="cyan" className="shrink-0">
            {category.slug}
          </DataTableStatusPill>
        </div>
        {category.description ? (
          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed text-pretty">
            {truncate(category.description, 100)}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground/60 italic">
            No description provided.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-3 mt-4 border-t-2 border-border/15">
        <span className="text-xs font-mono font-bold text-muted-foreground">
          {formatDate(category.createdAt)}
        </span>
        <div className="flex items-center gap-1.5">
          {canUpdate && (
            <Button
              variant="outline"
              size="icon"
              className="size-8 rounded-full hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
              onClick={() => onEdit(category)}
              aria-label={`Edit ${category.name}`}
            >
              <PencilIcon className="h-3.5 w-3.5" />
            </Button>
          )}
          {canDelete && (
            <Button
              variant="outline"
              size="icon"
              className="size-8 rounded-full hover:bg-destructive hover:text-destructive-foreground"
              onClick={() => onDelete(category)}
              aria-label={`Delete ${category.name}`}
            >
              <Trash2Icon className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function SoftDeletedCategoryCard({
  category,
  onRestore,
}: {
  category: SoftDeletedCategoryListItem;
  onRestore: (category: DeletedCategoryListItem) => void;
}) {
  const canRestore = usePermission("category_restore").hasPermission;

  return (
    <div className="flex flex-col justify-between h-full min-h-[156px] rounded-2xl border-2 border-border/55 bg-muted/60 p-5 transition-colors hover:bg-muted">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className="font-display font-extrabold text-base text-foreground truncate"
            title={category.name}
          >
            {category.name}
          </span>
          <DataTableStatusPill tone="rose" className="shrink-0">
            {category.slug}
          </DataTableStatusPill>
        </div>
        {category.description ? (
          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed text-pretty">
            {truncate(category.description, 100)}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground/60 italic">
            No description provided.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-3 mt-4 border-t-2 border-border/15">
        <div className="text-xs text-muted-foreground space-y-0.5 font-mono">
          <div>Deleted {formatDateTime(category.deletedAt)}</div>
          <div>Created {formatDate(category.createdAt)}</div>
        </div>
        {canRestore && (
          <Button
            variant="outline"
            size="sm"
            className="h-8 rounded-full px-3 gap-1.5 text-xs shrink-0 hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
            onClick={() => onRestore(category)}
            aria-label={`Restore ${category.name}`}
          >
            <RotateCcwIcon className="h-3.5 w-3.5" />
            Restore
          </Button>
        )}
      </div>
    </div>
  );
}

export function CategoryAdminList({ onAddCategory }: CategoryAdminListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentTab =
    (searchParams.get("tab") as "active" | "deleted") ?? DEFAULT_TAB;
  const isDeletedTab = currentTab === TAB_DELETED;

  const { active, softDeleted, isLoading, isValidating, error, mutate } =
    useCategoryAdminList();

  const [searchQuery, setSearchQuery] = useState("");
  const [editTarget, setEditTarget] = useState<CategoryListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryListItem | null>(
    null,
  );
  const [restoreTarget, setRestoreTarget] =
    useState<DeletedCategoryListItem | null>(null);

  const filteredActive = useMemo(() => {
    if (!searchQuery.trim()) return active;
    const q = searchQuery.toLowerCase().trim();
    return active.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q)),
    );
  }, [active, searchQuery]);

  const filteredSoftDeleted = useMemo(() => {
    if (!searchQuery.trim()) return softDeleted;
    const q = searchQuery.toLowerCase().trim();
    return softDeleted.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q)),
    );
  }, [softDeleted, searchQuery]);

  const handleTabChange = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("tab", value);
      router.push(`?${params.toString()}`, { scroll: false });
    },
    [router, searchParams],
  );

  const handleEditOpenChange = useCallback((open: boolean) => {
    if (!open) setEditTarget(null);
  }, []);

  const handleDeleteOpenChange = useCallback((open: boolean) => {
    if (!open) setDeleteTarget(null);
  }, []);

  const handleRestoreOpenChange = useCallback((open: boolean) => {
    if (!open) setRestoreTarget(null);
  }, []);

  const toast = useToast();
  const handleEditUpdated = useCallback(
    (category: CategoryDto) => {
      toast.success(
        "Category updated",
        `Changes to "${category.name}" saved.`,
      );
      setEditTarget(null);
      mutate();
    },
    [mutate, toast],
  );

  const handleDeleteDeleted = useCallback(
    (_id: string) => {
      setDeleteTarget(null);
      mutate();
    },
    [mutate],
  );

  const handleRestoreRestored = useCallback(
    (_category: CategoryDto) => {
      setRestoreTarget(null);
      mutate();
    },
    [mutate],
  );

  const isInitialLoading =
    isLoading &&
    !isValidating &&
    active.length === 0 &&
    softDeleted.length === 0;

  const renderEmptySearch = useCallback(
    (label: string) => (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-card/50 py-12 px-6 text-center">
        <p className="text-sm font-semibold text-foreground">
          No {label} matching &ldquo;{searchQuery}&rdquo;
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Try adjusting your search terms or clearing the filter.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-4 text-xs h-8 px-3"
          onClick={() => setSearchQuery("")}
        >
          Clear search
        </Button>
      </div>
    ),
    [searchQuery],
  );

  const renderActiveTabContent = useMemo(() => {
    if (isInitialLoading) return <CategoryAdminSkeleton tab="active" />;
    if (error) {
      return (
        <AdminErrorState
          error={error}
          onRetry={mutate}
          title="Failed to load categories"
          message={
            error.detail || "An unexpected error occurred. Please try again."
          }
          retryText="Try Again"
          variant="server"
        />
      );
    }
    if (active.length === 0) {
      return (
        <EmptyState
          icon={FolderTree}
          title="No categories yet"
          description="Create your first category to start organising quizzes by topic."
          actions={
            onAddCategory
              ? [
                  {
                    label: "Add Category",
                    onClick: onAddCategory,
                    variant: "default",
                    icon: FolderTree,
                  },
                ]
              : undefined
          }
          size="md"
        />
      );
    }
    if (filteredActive.length === 0) {
      return renderEmptySearch("categories");
    }
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredActive.map((category) => (
          <ActiveCategoryCard
            key={category.categoryId}
            category={category}
            onEdit={setEditTarget}
            onDelete={setDeleteTarget}
          />
        ))}
      </div>
    );
  }, [
    isInitialLoading,
    error,
    active,
    filteredActive,
    renderEmptySearch,
    mutate,
    onAddCategory,
  ]);

  const renderDeletedTabContent = useMemo(() => {
    if (isInitialLoading) return <CategoryAdminSkeleton tab="deleted" />;
    if (error) {
      return (
        <AdminErrorState
          error={error}
          onRetry={mutate}
          title="Failed to load categories"
          message={
            error.detail || "An unexpected error occurred. Please try again."
          }
          retryText="Try Again"
          variant="server"
        />
      );
    }
    if (softDeleted.length === 0) {
      return (
        <EmptyState
          icon={FolderTree}
          title="No soft-deleted categories"
          description="Categories you delete will appear here so you can restore them."
          size="md"
        />
      );
    }
    if (filteredSoftDeleted.length === 0) {
      return renderEmptySearch("soft-deleted categories");
    }
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredSoftDeleted.map((category) => (
          <SoftDeletedCategoryCard
            key={category.categoryId}
            category={category}
            onRestore={setRestoreTarget}
          />
        ))}
      </div>
    );
  }, [
    isInitialLoading,
    error,
    softDeleted,
    filteredSoftDeleted,
    renderEmptySearch,
    mutate,
  ]);

  const tabOptions = useMemo(
    () =>
      [
        {
          value: TAB_ACTIVE,
          label: active.length > 0 ? `Active (${active.length})` : "Active",
        },
        {
          value: TAB_DELETED,
          label:
            softDeleted.length > 0
              ? `Soft-deleted (${softDeleted.length})`
              : "Soft-deleted",
        },
      ] as const,
    [active.length, softDeleted.length],
  );

  return (
    <>
      <DataTableToolbar className="mb-5 rounded-2xl border-2 border-border">
        <DataTableFilterPills
          options={tabOptions}
          value={currentTab}
          onChange={handleTabChange}
          ariaLabel="Filter categories by status"
          mode="tablist"
        />

        <DataTableSearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search categories…"
          ariaLabel="Search categories by name or slug"
          clearAriaLabel="Clear search query"
          className="sm:w-72"
        />
      </DataTableToolbar>

      {isDeletedTab ? renderDeletedTabContent : renderActiveTabContent}

      {/* Edit dialog */}
      <CategoryEditDialog
        open={editTarget !== null}
        onOpenChange={handleEditOpenChange}
        category={editTarget}
        onUpdated={handleEditUpdated}
      />

      {/* Delete dialog */}
      <CategoryDeleteConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={handleDeleteOpenChange}
        category={deleteTarget}
        onDeleted={handleDeleteDeleted}
      />

      {/* Restore dialog */}
      <CategoryRestoreDialog
        open={restoreTarget !== null}
        onOpenChange={handleRestoreOpenChange}
        category={restoreTarget}
        onRestored={handleRestoreRestored}
      />
    </>
  );
}
