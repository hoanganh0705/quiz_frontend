import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";

import { useUpload } from "@/features/uploads/hooks/useUpload";
import { UploadResponseShapeError } from "@/features/uploads/services/uploads.service";

const mockUploadFile = vi.fn();

vi.mock("@/features/uploads/services/uploads.service", async () => {
  const actual = await vi.importActual<
    typeof import("@/features/uploads/services/uploads.service")
  >("@/features/uploads/services/uploads.service");
  return {
    ...actual,
    uploadFile: (...args: unknown[]) => mockUploadFile(...args),
  };
});

const VALID_RESULT = {
  publicId:
    "quiz-app/avatars/0d8e3a45-7d7a-71f0-9e2a-9b0d9e2c7f3b/0190f6a5-d2c4-7b3e-a8e9-2b9f7e2b8b1a",
  url: "https://cdn.example.com/avatar.webp",
  bytes: 1024,
  format: "webp",
  width: 256,
  height: 256,
  purpose: "avatar" as const,
};

describe("useUpload", () => {
  beforeEach(() => {
    mockUploadFile.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("uploads via uploads.service and retries once on transient 5xx failure", async () => {
    mockUploadFile
      .mockRejectedValueOnce(
        ApiError.fromInput({
          status: 503,
          code: "SERVICE_UNAVAILABLE",
          message: "Temporary outage",
        }),
      )
      .mockResolvedValueOnce(VALID_RESULT);

    const { result } = renderHook(() => useUpload());
    const file = new File(["img"], "avatar.png", { type: "image/png" });

    let response: unknown;
    await act(async () => {
      response = await result.current.upload({ file, purpose: "avatar" });
    });

    expect(response).toEqual(VALID_RESULT);
    expect(mockUploadFile).toHaveBeenCalledTimes(2);
    expect(result.current.error).toBeNull();
    expect(result.current.isUploading).toBe(false);
  });

  it("does NOT retry on 413 payload-too-large errors", async () => {
    mockUploadFile.mockRejectedValue(
      ApiError.fromInput({
        status: 413,
        code: "PAYLOAD_TOO_LARGE",
        message: "File too large",
      }),
    );

    const { result } = renderHook(() => useUpload());
    const file = new File(["img"], "avatar.png", { type: "image/png" });

    await act(async () => {
      await expect(
        result.current.upload({ file, purpose: "avatar" }),
      ).rejects.toMatchObject({
        status: 413,
        code: "UPLOAD_HTTP_413",
      });
    });

    expect(mockUploadFile).toHaveBeenCalledTimes(1);
    expect(result.current.error?.code).toBe("UPLOAD_HTTP_413");
  });

  it("maps malformed publicId errors to non-retryable UPLOAD_RESPONSE_MALFORMED", async () => {
    mockUploadFile.mockRejectedValue(new UploadResponseShapeError("bad-id"));

    const { result } = renderHook(() => useUpload());
    const file = new File(["img"], "avatar.png", { type: "image/png" });

    await act(async () => {
      await expect(
        result.current.upload({ file, purpose: "avatar" }),
      ).rejects.toMatchObject({
        code: "UPLOAD_RESPONSE_MALFORMED",
      });
    });

    expect(mockUploadFile).toHaveBeenCalledTimes(1);
  });
});
