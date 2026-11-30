"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { isApiError } from "@/lib/api";

import {
  uploadFile,
  UploadResponseShapeError,
  type UploadFileRequest,
  type UploadFileResponse,
} from "@/features/uploads/services/uploads.service";

export interface UseUploadOptions {
  /**
   * Maximum number of retries on transient failure (network error, 5xx).
   * Default is 1 — matches the backend plan's "retry-once" policy.
   */
  maxRetries?: number;
}

export interface UploadFailure extends Error {
  /** HTTP status code (0 when network error). */
  status: number;
  /** Stable application-level code, e.g. UPLOAD_HTTP_400, UPLOAD_NETWORK_ERROR. */
  code: string;
  /** Server response body when status >= 400. */
  body?: string;
}

export interface UseUploadReturn {
  /**
   * Upload a file. Resolves with the server's response on success.
   * Throws on permanent failure (after all retries are exhausted).
   */
  upload: (payload: UploadFileRequest) => Promise<UploadFileResponse>;
  /** True while an upload is in flight (including retries). */
  isUploading: boolean;
  /** 0-100 while uploading; null when not uploading. */
  progress: number | null;
  /** Last error from the last attempt, or null. */
  error: UploadFailure | null;
  /** Re-run the last failed attempt. No-op if no error is set. */
  retry: () => Promise<UploadFileResponse | null>;
  /** Reset transient state (error, progress) without retrying. */
  reset: () => void;
}

const NON_RETRYABLE_CODES = new Set<string>([
  "UPLOAD_ABORTED",
  "UPLOAD_HTTP_400",
  "UPLOAD_HTTP_401",
  "UPLOAD_HTTP_403",
  "UPLOAD_HTTP_413",
  "UPLOAD_HTTP_429",
  "UPLOAD_RESPONSE_MALFORMED",
]);

function makeFailure(
  status: number,
  code: string,
  message: string,
  body?: string,
): UploadFailure {
  const err = new Error(message) as UploadFailure;
  err.name = "UploadFailure";
  err.status = status;
  err.code = code;
  if (body !== undefined) err.body = body;
  return err;
}

function isAbortError(err: unknown): boolean {
  if (err instanceof DOMException && err.name === "AbortError") {
    return true;
  }
  if (err instanceof Error && err.name === "CanceledError") {
    return true;
  }
  if (isApiError(err) && String(err.code) === "ERR_CANCELED") {
    return true;
  }
  return false;
}

function toUploadFailure(err: unknown): UploadFailure {
  if (err instanceof Error && err.name === "UploadFailure" && "code" in err) {
    return err as UploadFailure;
  }
  if (isAbortError(err)) {
    return makeFailure(0, "UPLOAD_ABORTED", "Upload aborted");
  }
  if (err instanceof UploadResponseShapeError) {
    return makeFailure(200, "UPLOAD_RESPONSE_MALFORMED", err.message);
  }
  if (isApiError(err)) {
    if (err.status >= 400) {
      return makeFailure(
        err.status,
        `UPLOAD_HTTP_${err.status}`,
        err.message || `Upload failed with HTTP ${err.status}`,
      );
    }
    return makeFailure(
      0,
      "UPLOAD_NETWORK_ERROR",
      err.message || "Network error during upload",
    );
  }
  return makeFailure(
    0,
    "UPLOAD_UNKNOWN",
    err instanceof Error ? err.message : "Unknown upload error",
  );
}

/**
 * React hook for uploading files via `POST /api/v1/uploads`.
 *
 * Delegates to `uploadFile()` (Axios `customInstance` with `onUploadProgress`,
 * `AbortController`, auth/cookie refresh, and `STORAGE_PUBLIC_ID_PATTERN`
 * validation).
 */
export function useUpload(options: UseUploadOptions = {}): UseUploadReturn {
  const maxRetries = options.maxRetries ?? 1;

  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<UploadFailure | null>(null);

  const lastPayloadRef = useRef<UploadFileRequest | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  const runOnce = useCallback(
    async (payload: UploadFileRequest): Promise<UploadFileResponse> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const result = await uploadFile(payload, {
        signal: controller.signal,
        onUploadProgress: (percent) => {
          if (mountedRef.current) {
            setProgress(percent);
          }
        },
      });

      if (mountedRef.current) {
        setProgress(100);
      }
      return result;
    },
    [],
  );

  const upload = useCallback(
    async (payload: UploadFileRequest): Promise<UploadFileResponse> => {
      lastPayloadRef.current = payload;
      setIsUploading(true);
      setProgress(0);
      setError(null);

      let attempt = 0;
      let lastErr: UploadFailure | null = null;
      while (attempt <= maxRetries) {
        try {
          const result = await runOnce(payload);
          if (mountedRef.current) {
            setIsUploading(false);
            setProgress(null);
          }
          return result;
        } catch (err) {
          const failure = toUploadFailure(err);
          lastErr = failure;
          if (NON_RETRYABLE_CODES.has(failure.code)) {
            break;
          }
          if (attempt >= maxRetries) {
            break;
          }
          attempt += 1;
        }
      }

      if (mountedRef.current) {
        setIsUploading(false);
        setProgress(null);
        setError(lastErr);
      }
      throw lastErr;
    },
    [maxRetries, runOnce],
  );

  const retry = useCallback(async (): Promise<UploadFileResponse | null> => {
    const payload = lastPayloadRef.current;
    if (!payload) return null;
    try {
      return await upload(payload);
    } catch {
      return null;
    }
  }, [upload]);

  const reset = useCallback(() => {
    setError(null);
    setProgress(null);
    setIsUploading(false);
    lastPayloadRef.current = null;
  }, []);

  return {
    upload,
    isUploading,
    progress,
    error,
    retry,
    reset,
  };
}
