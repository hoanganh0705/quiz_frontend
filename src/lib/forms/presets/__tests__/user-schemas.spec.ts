import { describe, expect, it } from "vitest";

import { updateMyProfileSchema } from "../index";

describe("updateMyProfileSchema", () => {
  it("accepts a valid minimal payload (empty object)", () => {
    const result = updateMyProfileSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("accepts a valid full payload", () => {
    const result = updateMyProfileSchema.safeParse({
      displayName: "Jane Doe",
      bio: "Quiz enthusiast from Berlin.",
      pronouns: "she/her",
      location: "Berlin, Germany",
      websiteUrl: "https://janedoe.example",
      avatarPublicId:
        "00000000-0000-7000-8000-000000000000/00000000-0000-7000-8000-000000000000",
    });
    expect(result.success).toBe(true);
  });

  it("accepts a payload with only displayName", () => {
    const result = updateMyProfileSchema.safeParse({
      displayName: "New Name",
    });
    expect(result.success).toBe(true);
  });

  it("accepts nullable fields set to null", () => {
    const result = updateMyProfileSchema.safeParse({
      bio: null,
      pronouns: null,
      location: null,
      websiteUrl: null,
      avatarPublicId: null,
    });
    expect(result.success).toBe(true);
  });

  it("accepts an empty string for websiteUrl (optional URL cleared)", () => {
    const result = updateMyProfileSchema.safeParse({
      websiteUrl: "",
    });
    expect(result.success).toBe(true);
  });

  it("rejects displayName exceeding 100 characters", () => {
    const result = updateMyProfileSchema.safeParse({
      displayName: "A".repeat(101),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toMatch(/100/);
    }
  });

  it("rejects bio exceeding 500 characters", () => {
    const result = updateMyProfileSchema.safeParse({
      bio: "x".repeat(501),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toMatch(/500/);
    }
  });

  it("rejects pronouns exceeding 30 characters", () => {
    const result = updateMyProfileSchema.safeParse({
      pronouns: "A".repeat(31),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toMatch(/30/);
    }
  });

  it("rejects location exceeding 100 characters", () => {
    const result = updateMyProfileSchema.safeParse({
      location: "A".repeat(101),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toMatch(/100/);
    }
  });

  it("rejects an invalid websiteUrl (not a URL)", () => {
    const result = updateMyProfileSchema.safeParse({
      websiteUrl: "not-a-url",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid avatarPublicId (not a publicId shape)", () => {
    const result = updateMyProfileSchema.safeParse({
      avatarPublicId: "not-a-public-id-at-all",
    });
    expect(result.success).toBe(false);
  });

  it("rejects unknown top-level keys (strict mode)", () => {
    const result = updateMyProfileSchema.safeParse({
      unknownField: "should fail",
    });
    expect(result.success).toBe(false);
  });
});
