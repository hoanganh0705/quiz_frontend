import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { customInstance } from "@/lib/api";
import { uploadControllerBindUpload } from "@/lib/api/generated/hooks/uploads/uploads";

import {
  bindUploadedAsset,
  uploadFile,
  UploadResponseShapeError,
} from "../uploads.service";

const mockBindUpload = vi.fn();
const mockRequest = vi.fn();

vi.mock("@/lib/api", () => ({
  customInstance: {
    request: (...args: unknown[]) => mockRequest(...args),
  },
}));

vi.mock("@/lib/api/generated/hooks/uploads/uploads", () => ({
  uploadControllerBindUpload: (...args: unknown[]) => mockBindUpload(...args),
}));

const VALID_AVATAR_PUBLIC_ID =
  "quiz-app/avatars/0d8e3a45-7d7a-71f0-9e2a-9b0d9e2c7f3b/0190f6a5-d2c4-7b3e-a8e9-2b9f7e2b8b1a";
const VALID_QUIZ_PUBLIC_ID =
  "quiz-app/quizzes/0d8e3a45-7d7a-71f0-9e2a-9b0d9e2c7f3b/0190f6a5-d2c4-7b3e-a8e9-2b9f7e2b8b1a";

describe("uploads.service", () => {
  beforeEach(() => {
    mockBindUpload.mockReset();
    mockRequest.mockReset();
    void customInstance;
    void uploadControllerBindUpload;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("uploadFile", () => {
    it("sends multipart FormData through customInstance and reports upload progress", async () => {
      const payload = {
        publicId: VALID_AVATAR_PUBLIC_ID,
        url: "https://cdn.example.com/avatar.webp",
        bytes: 1024,
        format: "webp",
        width: 256,
        height: 256,
        purpose: "avatar" as const,
      };
      mockRequest.mockImplementation(
        async (config: {
          onUploadProgress?: (event: { loaded: number; total?: number }) => void;
        }) => {
          config.onUploadProgress?.({ loaded: 50, total: 100 });
          return { data: { data: payload } };
        },
      );

      const onUploadProgress = vi.fn();
      const file = new File(["img"], "avatar.png", { type: "image/png" });
      const result = await uploadFile(
        { file, purpose: "avatar" },
        { onUploadProgress },
      );

      expect(result).toEqual(payload);
      expect(onUploadProgress).toHaveBeenCalledWith(50);
      expect(mockRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          url: "/api/v1/uploads",
          method: "POST",
          headers: { "Content-Type": undefined },
        }),
      );
    });

    it("rejects malformed publicId responses with UploadResponseShapeError", async () => {
      mockRequest.mockResolvedValue({
        data: {
          publicId: "evil/../../etc/passwd",
          url: "https://cdn.example.com/x.png",
          bytes: 10,
          format: "png",
          width: 10,
          height: 10,
          purpose: "avatar",
        },
      });

      const file = new File(["img"], "avatar.png", { type: "image/png" });
      await expect(
        uploadFile({ file, purpose: "avatar" }),
      ).rejects.toBeInstanceOf(UploadResponseShapeError);
    });
  });

  describe("bindUploadedAsset", () => {
    it("calls the generated SDK with an encoded publicId and JSON purpose", async () => {
      const response = {
        publicId: VALID_AVATAR_PUBLIC_ID,
        bound: true,
        purpose: "avatar" as const,
        ownerId: "0d8e3a45-7d7a-71f0-9e2a-9b0d9e2c7f3b",
      };
      mockBindUpload.mockResolvedValue(response);

      await expect(
        bindUploadedAsset({ publicId: VALID_AVATAR_PUBLIC_ID, purpose: "avatar" }),
      ).resolves.toEqual(response);

      expect(mockBindUpload).toHaveBeenCalledTimes(1);
      expect(mockBindUpload).toHaveBeenCalledWith({
        publicId: VALID_AVATAR_PUBLIC_ID,
        purpose: "avatar",
      });
    });

    it("supports the quiz purpose", async () => {
      mockBindUpload.mockResolvedValue({
        publicId: VALID_QUIZ_PUBLIC_ID,
        bound: true,
        purpose: "quiz",
        ownerId: "0d8e3a45-7d7a-71f0-9e2a-9b0d9e2c7f3b",
      });

      await bindUploadedAsset({
        publicId: VALID_QUIZ_PUBLIC_ID,
        purpose: "quiz",
      });

      expect(mockBindUpload).toHaveBeenCalledWith({
        publicId: VALID_QUIZ_PUBLIC_ID,
        purpose: "quiz",
      });
    });

    it("rejects a malformed publicId before the SDK is called", async () => {
      await expect(
        bindUploadedAsset({ publicId: "not-a-valid-id", purpose: "avatar" }),
      ).rejects.toBeInstanceOf(UploadResponseShapeError);
      expect(mockBindUpload).not.toHaveBeenCalled();
    });

    it("rejects an empty publicId", async () => {
      await expect(
        bindUploadedAsset({ publicId: "", purpose: "avatar" }),
      ).rejects.toBeInstanceOf(UploadResponseShapeError);
      expect(mockBindUpload).not.toHaveBeenCalled();
    });

    it("propagates SDK errors", async () => {
      mockBindUpload.mockRejectedValue(
        new Error("Request failed with status code 404"),
      );

      await expect(
        bindUploadedAsset({ publicId: VALID_AVATAR_PUBLIC_ID, purpose: "avatar" }),
      ).rejects.toThrow("Request failed with status code 404");
    });
  });
});
