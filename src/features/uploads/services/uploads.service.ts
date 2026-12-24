import { customInstance } from "@/lib/api";
import { uploadControllerBindUpload } from "@/lib/api/generated/hooks/uploads/uploads";
import {
  STORAGE_PUBLIC_ID_INVALID_MESSAGE,
  STORAGE_PUBLIC_ID_PATTERN,
} from "@/lib/storage/public-id-pattern";

import type {
  BindUploadRequestDto,
  BindUploadResponseDto,
  UploadFileResponseDto,
} from "@/lib/api/generated/schemas";

export interface UploadFileRequest {
  file: File;
  purpose: "avatar" | "quiz";
}

export type UploadFileResponse = UploadFileResponseDto;

export interface UploadFileOptions {
  signal?: AbortSignal;
  onUploadProgress?: (percent: number) => void;
}

export interface BindUploadRequest {
  publicId: string;
  purpose: BindUploadRequestDto["purpose"];
}

export type BindUploadResponse = BindUploadResponseDto;

export class UploadResponseShapeError extends Error {
  constructor(publicId: string) {
    super(
      `Upload endpoint returned a malformed publicId: ${publicId}. ${STORAGE_PUBLIC_ID_INVALID_MESSAGE}`,
    );
    this.name = "UploadResponseShapeError";
  }
}

function unwrapUploadPayload<T extends object>(
  raw: T | { data?: T } | null | undefined,
): T | null {
  if (!raw || typeof raw !== "object") return null;
  if ("data" in raw && raw.data && typeof raw.data === "object") {
    return raw.data;
  }
  return raw as T;
}

/**
 * Uploads an image via `POST /api/v1/uploads` through the shared Axios
 * `customInstance` (inheriting `NEXT_PUBLIC_API_URL`, `withCredentials`,
 * auth token/refresh interceptors, and structured `ApiError` coercion),
 * reports byte upload progress, and validates the returned `publicId`.
 */
export async function uploadFile(
  payload: UploadFileRequest,
  options: UploadFileOptions = {},
): Promise<UploadFileResponse> {
  const formData = new FormData();
  formData.append("file", payload.file);
  formData.append("purpose", payload.purpose);

  const response = await customInstance.request<
    UploadFileResponse | { data?: UploadFileResponse }
  >({
    url: "/api/v1/uploads",
    method: "POST",
    data: formData,
    headers: {
      "Content-Type": undefined,
    },
    signal: options.signal,
    onUploadProgress: options.onUploadProgress
      ? (event) => {
          if (typeof event.total === "number" && event.total > 0) {
            const percent = Math.min(
              100,
              Math.max(0, Math.round((event.loaded / event.total) * 100)),
            );
            options.onUploadProgress?.(percent);
          }
        }
      : undefined,
  });

  const result = unwrapUploadPayload(response.data);
  if (
    !result ||
    typeof result.publicId !== "string" ||
    !STORAGE_PUBLIC_ID_PATTERN.test(result.publicId)
  ) {
    throw new UploadResponseShapeError(String(result?.publicId ?? ""));
  }

  return result;
}

/**
 * Persists `(publicId, ownerId, purpose)` ownership after a direct-to-storage
 * upload. Validates `publicId` client-side before sending and URI-encodes the
 * slash-delimited publicId path parameter.
 */
export async function bindUploadedAsset(
  payload: BindUploadRequest,
): Promise<BindUploadResponse> {
  if (!STORAGE_PUBLIC_ID_PATTERN.test(payload.publicId)) {
    throw new UploadResponseShapeError(payload.publicId);
  }
  const response = await uploadControllerBindUpload({
    publicId: payload.publicId,
    purpose: payload.purpose,
  });
  const unwrapped = unwrapUploadPayload(
    response as unknown as BindUploadResponse | { data?: BindUploadResponse },
  );
  if (!unwrapped) {
    throw new UploadResponseShapeError(payload.publicId);
  }
  return unwrapped;
}
