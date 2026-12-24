"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";

import CollectionColorPicker from "./CollectionColorPicker";

import type { BookmarkCollection } from "@/features/bookmarks/types";
import type { UserCopyEntry } from "@/lib/api/error-codes";
import type {
  CreateCollectionDto,
  UpdateCollectionDto,
} from "@/lib/api/generated/schemas";

interface CollectionFormDialogBaseProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conflictError?: UserCopyEntry | null;
  isSubmitting?: boolean;
}

interface CollectionCreateFormProps extends CollectionFormDialogBaseProps {
  mode: "create";
  onSubmit: (data: CreateCollectionDto) => Promise<void>;
  fieldErrors?: {
    name?: string[];
    description?: string[];
  };
}

interface CollectionRenameFormProps extends CollectionFormDialogBaseProps {
  mode: "rename";
  collection: BookmarkCollection;
  existingCollections?: readonly BookmarkCollection[];
  onSubmit: (data: UpdateCollectionDto) => Promise<void>;
  onColorChange?: (color: string) => Promise<void>;
  fieldErrors?: {
    name?: string[];
  };
}

export type CollectionFormDialogProps =
  | CollectionCreateFormProps
  | CollectionRenameFormProps;

const NAME_MIN_LENGTH = 1;
const NAME_MAX_LENGTH = 50;
const LIVE_VALIDATION_DELAY = 300;

function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < NAME_MIN_LENGTH) {
    return "Name is required";
  }
  if (trimmed.length > NAME_MAX_LENGTH) {
    return `Name must be ${NAME_MAX_LENGTH} characters or less`;
  }
  return null;
}

function checkNameConflict(
  name: string,
  currentCollectionId: string,
  existingCollections?: readonly BookmarkCollection[],
): boolean {
  if (!existingCollections) return false;
  const normalizedName = name.trim().toLowerCase();
  return existingCollections.some(
    (c) =>
      c.collectionId !== currentCollectionId &&
      c.name.trim().toLowerCase() === normalizedName,
  );
}

export default function CollectionFormDialog(props: CollectionFormDialogProps) {
  const {
    mode,
    open,
    onOpenChange,
    conflictError,
    fieldErrors,
    isSubmitting = false,
  } = props;

  const isCreate = mode === "create";
  const collection = mode === "rename" ? props.collection : null;
  const existingCollections =
    mode === "rename" ? props.existingCollections : undefined;
  const onColorChange = mode === "rename" ? props.onColorChange : undefined;
  const descriptionError =
    mode === "create" ? props.fieldErrors?.description?.[0] : undefined;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [touched, setTouched] = useState(false);
  const [isSubmittingLocal, setIsSubmittingLocal] = useState(false);
  const [liveConflict, setLiveConflict] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const initialName = collection?.name ?? "";
  const collectionId = collection?.collectionId ?? "";

  useEffect(() => {
    if (!open) return;

    setName(initialName);
    setDescription("");
    setTouched(false);
    setLiveConflict(false);

    const focusTimer = setTimeout(() => nameInputRef.current?.focus(), 50);
    return () => clearTimeout(focusTimer);
  }, [open, collectionId, initialName]);

  useEffect(() => {
    if (isCreate || !touched || !collectionId) return;

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      setLiveConflict(
        checkNameConflict(name, collectionId, existingCollections),
      );
    }, LIVE_VALIDATION_DELAY);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [isCreate, name, touched, collectionId, existingCollections]);

  const nameChanged = useMemo(() => {
    if (isCreate) return true;
    return name.trim() !== initialName.trim();
  }, [isCreate, name, initialName]);

  const nameError =
    (touched ? validateName(name) : null) ??
    (!isCreate && liveConflict
      ? "A collection with this name already exists"
      : null) ??
    fieldErrors?.name?.[0] ??
    conflictError?.body ??
    null;

  const handleSubmit = useCallback(async () => {
    setTouched(true);
    const trimmedName = name.trim();
    if (!trimmedName) return;

    setIsSubmittingLocal(true);
    try {
      if (props.mode === "create") {
        await props.onSubmit({
          name: trimmedName,
          description: description.trim() || undefined,
        });
      } else {
        const payload: UpdateCollectionDto = {};
        if (nameChanged) {
          payload.name = trimmedName;
        }
        await props.onSubmit(payload);
      }
      onOpenChange(false);
    } catch {
      // Error handling is done via props
    } finally {
      setIsSubmittingLocal(false);
    }
  }, [props, name, description, nameChanged, onOpenChange]);

  const handleColorChange = useCallback(
    async (newColor: string) => {
      if (onColorChange) {
        await onColorChange(newColor);
      }
    },
    [onColorChange],
  );

  const isSubmittingFinal = isSubmitting || isSubmittingLocal;
  const canSubmit = isCreate
    ? name.trim().length >= NAME_MIN_LENGTH && !isSubmittingFinal
    : name.trim().length >= NAME_MIN_LENGTH &&
      nameChanged &&
      !isSubmittingFinal &&
      !liveConflict;

  const nameInputId = isCreate ? "collection-name" : "collection-rename-name";
  const nameErrorId = isCreate
    ? "collection-name-error"
    : "collection-rename-error";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-106.25">
        <DialogHeader>
          <DialogTitle>
            {isCreate ? "Create Collection" : "Rename Collection"}
          </DialogTitle>
          <DialogDescription>
            {isCreate
              ? "Organize your bookmarked quizzes into a collection."
              : "Update your collection name."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) {
              void handleSubmit();
            }
          }}
        >
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor={nameInputId}>Name</Label>
              <Input
                ref={nameInputRef}
                id={nameInputId}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched(true)}
                placeholder="e.g., Science Quizzes"
                autoFocus={isCreate}
                disabled={isSubmittingFinal}
                aria-describedby={nameError ? nameErrorId : undefined}
                aria-invalid={!!nameError}
              />
              {nameError && (
                <p
                  id={nameErrorId}
                  className="text-sm text-destructive"
                  role="alert"
                >
                  {nameError}
                </p>
              )}
            </div>

            {isCreate && (
              <div className="grid gap-2">
                <Label htmlFor="collection-description">
                  Description (optional)
                </Label>
                <Textarea
                  id="collection-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add a description for this collection..."
                  rows={2}
                  disabled={isSubmittingFinal}
                  aria-describedby={
                    descriptionError
                      ? "collection-description-error"
                      : undefined
                  }
                />
                {descriptionError && (
                  <p
                    id="collection-description-error"
                    className="text-sm text-destructive"
                    role="alert"
                  >
                    {descriptionError}
                  </p>
                )}
              </div>
            )}

            {!isCreate && collection && onColorChange && (
              <div className="grid gap-2">
                <Label>Color</Label>
                <CollectionColorPicker
                  value={collection.color ?? "#3b82f6"}
                  onChange={handleColorChange}
                  disabled={isSubmittingFinal}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmittingFinal}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!canSubmit}
              className="bg-default hover:bg-default-hover text-white"
            >
              {isCreate
                ? isSubmittingFinal
                  ? "Creating..."
                  : "Create"
                : isSubmittingFinal
                  ? "Saving..."
                  : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
