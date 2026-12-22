"use client";

import * as React from "react";

import { Image as ImageIcon, Loader2, X } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { useUpload } from "@/features/uploads/hooks/useUpload";

import { Label } from "@/components/ui/Label";

import { cn } from "@/shared/utils/merge-class-names";

import type {
  UploadFileRequest,
  UploadFileResponse,
} from "@/features/uploads/services/uploads.service";

type UploadPurpose = UploadFileRequest["purpose"];

const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;

export interface StandaloneImageUploadProps {
  id?: string;
  label: string;
  description?: string;
  purpose: UploadPurpose;
  previewUrl: string | null;
  onUploaded: (result: UploadFileResponse) => void;
  onRemove: () => void;
  maxBytes?: number;
  disabled?: boolean;
  error?: string;
  className?: string;
  testIdPrefix?: string;
}

export function StandaloneImageUpload({
  id,
  label,
  description,
  purpose,
  previewUrl,
  onUploaded,
  onRemove,
  maxBytes = DEFAULT_MAX_BYTES,
  disabled = false,
  error,
  className,
  testIdPrefix = "standalone-image-upload",
}: StandaloneImageUploadProps): React.ReactElement {
  const toast = useToast();
  const generatedId = React.useId();
  const inputId = id ?? generatedId;

  const [oversize, setOversize] = React.useState<{
    fileName: string;
    fileSize: number;
  } | null>(null);
  const [localFallbackUrl, setLocalFallbackUrl] = React.useState<string | null>(
    null,
  );
  const [useLocalFallback, setUseLocalFallback] = React.useState(false);
  const [previewFailedUrl, setPreviewFailedUrl] = React.useState<string | null>(
    null,
  );
  const localFallbackUrlRef = React.useRef<string | null>(null);

  const revokeLocalFallback = React.useCallback(() => {
    if (localFallbackUrlRef.current) {
      URL.revokeObjectURL(localFallbackUrlRef.current);
      localFallbackUrlRef.current = null;
    }
    setLocalFallbackUrl(null);
    setUseLocalFallback(false);
  }, []);

  React.useEffect(() => {
    return () => {
      if (localFallbackUrlRef.current) {
        URL.revokeObjectURL(localFallbackUrlRef.current);
        localFallbackUrlRef.current = null;
      }
    };
  }, []);

  const { upload, isUploading, progress } = useUpload();

  const descriptionId = description ? `${inputId}-desc` : undefined;
  const errorId = error ? `${inputId}-err` : undefined;
  const describedBy =
    [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

  const handleFile = React.useCallback(
    async (file: File | undefined): Promise<void> => {
      if (!file) {
        setOversize(null);
        return;
      }
      if (file.size > maxBytes) {
        setOversize({ fileName: file.name, fileSize: file.size });
        return;
      }
      setOversize(null);
      setPreviewFailedUrl(null);
      setUseLocalFallback(false);
      try {
        const result = await upload({ file, purpose });
        revokeLocalFallback();
        if (
          typeof URL !== "undefined" &&
          typeof URL.createObjectURL === "function"
        ) {
          const objectUrl = URL.createObjectURL(file);
          localFallbackUrlRef.current = objectUrl;
          setLocalFallbackUrl(objectUrl);
        }
        onUploaded(result);
      } catch (err: unknown) {
        pushErrorToast(toast, err, "Upload failed");
      }
    },
    [maxBytes, onUploaded, purpose, revokeLocalFallback, toast, upload],
  );

  function handleChange(event: React.ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    event.target.value = "";
    void handleFile(file ?? undefined);
  }

  function handleRemove(): void {
    setOversize(null);
    setPreviewFailedUrl(null);
    revokeLocalFallback();
    onRemove();
  }

  const effectivePreviewUrl = useLocalFallback
    ? localFallbackUrl
    : previewUrl;
  const isPreviewBroken =
    effectivePreviewUrl !== null && previewFailedUrl === effectivePreviewUrl;

  return (
    <div className={cn("space-y-2", className)} data-testid={testIdPrefix}>
      <Label htmlFor={inputId}>{label}</Label>
      {description ? (
        <p id={descriptionId} className="text-xs text-muted-foreground">
          {description}
        </p>
      ) : null}

      {effectivePreviewUrl ? (
        <div
          className="relative inline-block rounded-md border bg-muted p-2"
          data-testid={`${testIdPrefix}-preview`}
        >
          {isPreviewBroken ? (
            <div className="flex items-center gap-2.5 px-2 py-2 text-xs text-muted-foreground">
              <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Image attached (preview unavailable)</span>
            </div>
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={effectivePreviewUrl}
              alt={`${label} preview`}
              className="max-h-40 max-w-xs rounded object-contain"
              onError={() => {
                if (localFallbackUrl && !useLocalFallback) {
                  setUseLocalFallback(true);
                  return;
                }
                setPreviewFailedUrl(effectivePreviewUrl);
              }}
            />
          )}
          <button
            type="button"
            onClick={handleRemove}
            disabled={disabled || isUploading}
            className="absolute -right-2 -top-2 inline-flex h-6 w-6 items-center justify-center rounded-full border bg-background text-muted-foreground hover:text-foreground disabled:opacity-50"
            aria-label="Remove image"
            data-testid={`${testIdPrefix}-remove`}
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <input
          id={inputId}
          type="file"
          accept="image/*"
          disabled={disabled || isUploading}
          onChange={handleChange}
          aria-describedby={describedBy}
          className="block w-full cursor-pointer text-sm text-foreground file:mr-4 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-secondary/80 disabled:cursor-not-allowed disabled:opacity-50"
          data-testid={`${testIdPrefix}-input`}
        />
      )}

      {isUploading ? (
        <div
          className="flex items-center gap-2 text-xs text-muted-foreground"
          role="status"
          aria-live="polite"
          data-testid={`${testIdPrefix}-progress`}
        >
          <Loader2
            className="h-3 w-3 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
          <span className="font-mono tabular-nums">
            Uploading… {progress === null ? "" : `${progress}%`}
          </span>
        </div>
      ) : null}

      {oversize ? (
        <p
          className="text-xs text-destructive"
          role="alert"
          data-testid={`${testIdPrefix}-oversize`}
        >
          Reduce file size — maximum {(maxBytes / (1024 * 1024)).toFixed(0)} MB
          (selected {oversize.fileName} is{" "}
          {(oversize.fileSize / (1024 * 1024)).toFixed(1)} MB).
        </p>
      ) : null}

      {error ? (
        <p id={errorId} className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
