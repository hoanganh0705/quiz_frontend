"use client";

import { useCallback, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/AlertDialog";
import { Button } from "@/components/ui/Button";
import { RotateCcwIcon } from "lucide-react";
import { ApiError } from "@/lib/api";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";
import { usePermission } from "@/features/admin/hooks";
import { PermissionDeniedNotice } from "@/features/admin/components/PermissionDeniedNotice";
import { RequestIdBanner } from "@/features/admin/components/RequestIdBanner";

import type { TagDto, DeletedTagListItem } from "../tag-types";
import { useRestoreTag } from "../hooks/useRestoreTag";
import { SlugConflictNotice } from "@/features/admin/components/SlugConflictNotice";

export interface TagRestoreDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;

  tag: DeletedTagListItem | null;

  onRestored: (tag: TagDto) => void;
}

const PERMISSION = "tag_restore";

export function TagRestoreDialog({
  open,
  onOpenChange,
  tag,
  onRestored,
}: TagRestoreDialogProps) {
  const toast = useToast();
  const { hasPermission } = usePermission(PERMISSION);
  const { restore, isPending, error, reset } = useRestoreTag();

  const [renamedSlug, setRenamedSlug] = useState("");

  const isSlugConflict =
    error != null && (error as ApiError).code === "TAG_SLUG_CONFLICT";
  const isAlreadyActive =
    error != null && (error as ApiError).code === "TAG_ALREADY_ACTIVE";
  const isInvariant =
    error != null && (error as ApiError).code === "TAG_RESTORE_INVARIANT";

  const isStableError = isAlreadyActive || isInvariant;

  const handleConfirm = useCallback(async () => {
    if (tag === null) return;
    try {
      const restored = await restore(tag.tagId);
      toast.success("Tag restored", `"${restored.name}" is active again.`);
      onRestored(restored);
      onOpenChange(false);
    } catch (err) {
      pushErrorToast(toast, err, "Couldn't restore tag");
    }
  }, [tag, restore, onRestored, onOpenChange, toast]);

  const handleConflictRename = useCallback(async () => {
    if (tag === null || !renamedSlug.trim() || isPending) return;
    try {
      const restored = await restore(tag.tagId, { renamedSlug });
      toast.success("Tag restored", `"${restored.name}" is active again.`);
      onRestored(restored);
      onOpenChange(false);
    } catch (err) {
      pushErrorToast(toast, err, "Couldn't restore tag");
    }
  }, [tag, renamedSlug, isPending, restore, onRestored, onOpenChange, toast]);

  const handleClose = useCallback(() => {
    reset();
    setRenamedSlug("");
    onOpenChange(false);
  }, [reset, onOpenChange]);

  if (!hasPermission) {
    return (
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent>
          <PermissionDeniedNotice variant="control" />
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  if (tag === null) {
    return null;
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <RotateCcwIcon className="h-5 w-5" />
            Restore tag
          </AlertDialogTitle>
          <AlertDialogDescription>
            Restore &ldquo;{tag.name}&rdquo;? It will appear in the active list
            again.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {/* Stable errors — no retry path. */}
        {isStableError && (
          <p className="text-sm text-muted-foreground" role="status">
            {isAlreadyActive
              ? "This tag is already active and cannot be restored."
              : "This tag cannot be restored due to a system constraint."}
          </p>
        )}

        {/* Request ID on errors that have one. */}
        {error != null && (error as ApiError).requestId ? (
          <RequestIdBanner error={error as ApiError} />
        ) : null}

        {/* Slug conflict rename section. */}
        {isSlugConflict && (
          <SlugConflictNotice
            error={error as ApiError}
            mode="restore"
            renamedSlug={renamedSlug}
            onRenamedSlugChange={setRenamedSlug}
          />
        )}

        <AlertDialogFooter>
          <AlertDialogCancel type="button" asChild>
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isPending}
            >
              {isStableError ? "Close" : "Cancel"}
            </Button>
          </AlertDialogCancel>
          {!isStableError && (
            <AlertDialogAction asChild>
              <Button
                variant="default"
                onClick={isSlugConflict ? handleConflictRename : handleConfirm}
                disabled={isPending || (isSlugConflict && !renamedSlug.trim())}
              >
                <RotateCcwIcon className="h-4 w-4" />
                {isPending
                  ? "Restoring…"
                  : isSlugConflict
                    ? "Restore with new slug"
                    : "Restore tag"}
              </Button>
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
