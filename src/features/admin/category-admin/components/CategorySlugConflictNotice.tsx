"use client";

import { useId } from "react";

import {
  SlugConflictNotice,
  type SlugConflictNoticeProps,
} from "@/features/admin/components/SlugConflictNotice";

export interface CategorySlugConflictNoticeProps extends Omit<
  SlugConflictNoticeProps,
  "conflictingName"
> {
  conflictingCategoryName?: string;
}

export function CategorySlugConflictNotice({
  error,
  mode,
  renamedSlug,
  onRenamedSlugChange,
  conflictingCategoryName,
  disabled = false,
}: CategorySlugConflictNoticeProps) {
  const inputId = useId();
  const requestId = error.requestId;

  return (
    <div className="space-y-4">
      <SlugConflictNotice
        error={error}
        mode={mode}
        renamedSlug={renamedSlug}
        onRenamedSlugChange={onRenamedSlugChange}
        disabled={disabled}
        conflictingName={conflictingCategoryName}
      />
      {/* Render an inputId-bound hidden marker so testID selectors can
          target the rename input; the underlying SlugConflictNotice
          owns the actual input. */}
      <input type="hidden" id={inputId} value={renamedSlug} readOnly />
      {requestId && (
        <p className="text-xs text-muted-foreground">Request ID: {requestId}</p>
      )}
    </div>
  );
}
