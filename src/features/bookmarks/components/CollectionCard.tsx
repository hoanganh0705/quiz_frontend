"use client";

import { memo } from "react";
import { useRouter } from "next/navigation";

import { FolderOpen, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import { getCollectionColorClasses } from "@/features/bookmarks/types";

import { Button } from "@/components/ui/Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";

import type { BookmarkCollection } from "@/features/bookmarks/types";

interface CollectionCardProps {
  collection: BookmarkCollection;

  isSelected?: boolean;

  onSelect?: () => void;

  onRename?: () => void;

  onChangeColor?: () => void;

  onDelete?: () => void;
}

const CollectionCard = memo(function CollectionCard({
  collection,
  isSelected = false,
  onSelect,
  onRename,
  onChangeColor,
  onDelete,
}: CollectionCardProps) {
  const router = useRouter();
  const colorClasses = getCollectionColorClasses(collection);
  const hasActions = onRename || onChangeColor || onDelete;

  const handleSelect = () => {
    if (onSelect) {
      onSelect();
    } else {
      router.push(`/bookmarks/${collection.collectionId}`);
    }
  };

  return (
    <div
      onClick={handleSelect}
      className={`group relative overflow-hidden rounded-xl border bg-card p-4 cursor-pointer transition-all ${
        isSelected
          ? "border-2 border-border bg-brutal-yellow-soft brutal-shadow-xs"
          : "border-2 border-border bg-card hover:bg-accent/40"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${colorClasses.badgeBg}`}
          >
            <FolderOpen
              className={`h-5 w-5 ${colorClasses.iconText}`}
              aria-hidden="true"
            />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm text-foreground truncate group-hover:text-brand transition-colors">
              {collection.name}
            </h3>

            {collection.description && (
              <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                {collection.description}
              </p>
            )}

            <p className="mt-1.5 text-xs text-muted-foreground font-mono tabular-nums">
              {collection.quizCount === 0
                ? "No quizzes saved yet"
                : `${collection.quizCount} ${collection.quizCount === 1 ? "quiz" : "quizzes"}`}
            </p>
          </div>
        </div>

        {hasActions && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label="Collection options"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onRename && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    onRename();
                  }}
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Rename
                </DropdownMenuItem>
              )}
              {onChangeColor && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeColor();
                  }}
                >
                  <FolderOpen className="mr-2 h-4 w-4" />
                  Change color
                </DropdownMenuItem>
              )}
              {onDelete && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                  }}
                  className="text-destructive dark:text-red-400"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  );
});

export default CollectionCard;
