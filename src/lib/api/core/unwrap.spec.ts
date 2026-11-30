import axios from "axios";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { customInstance } from "./custom-instance";
import { inspectEnvelope, isEnvelopeResult, isNullResult } from "./unwrap";

import type { InternalAxiosRequestConfig } from "axios";

describe("inspectEnvelope — four-case contract", () => {
  it("case 1: object with data key unwraps to inner value", () => {
    const input = { data: { foo: "bar" }, meta: { requestId: "req-1" } };
    const result = inspectEnvelope(input);
    expect(result.kind).toBe("envelope");
    if (result.kind === "envelope") {
      expect(result.value).toEqual({ foo: "bar" });
    }
  });

  it('case 2: { data: null } unwraps to { kind: "envelope", value: null }', () => {
    const input = { data: null, meta: {} };
    const result = inspectEnvelope(input);
    expect(result.kind).toBe("envelope");
    if (result.kind === "envelope") {
      expect(result.value).toBeNull();
    }
  });

  it("case 3: paginated list — returns the array, meta.pagination is sibling", () => {
    const input = {
      data: [1, 2, 3],
      meta: { pagination: { total: 100, page: 1 } },
    };
    const result = inspectEnvelope(input);
    expect(result.kind).toBe("envelope");
    if (result.kind === "envelope") {
      expect(result.value).toEqual([1, 2, 3]);
    }
  });

  it('case 4: non-object payload returns { kind: "primitive", value }', () => {
    expect(inspectEnvelope(42)).toEqual({ kind: "primitive", value: 42 });
    expect(inspectEnvelope("hello")).toEqual({
      kind: "primitive",
      value: "hello",
    });
    expect(inspectEnvelope(true)).toEqual({ kind: "primitive", value: true });
    expect(inspectEnvelope(false)).toEqual({ kind: "primitive", value: false });
  });

  it('case 5: null payload returns { kind: "null" }', () => {
    expect(inspectEnvelope(null)).toEqual({ kind: "null" });
  });

  it('case 6: object without data key returns { kind: "passthrough", value }', () => {
    const input = { foo: "bar" };
    const result = inspectEnvelope(input);
    expect(result.kind).toBe("passthrough");
    if (result.kind === "passthrough") {
      expect(result.value).toEqual({ foo: "bar" });
    }
  });

  it('edge: undefined payload returns { kind: "null" }', () => {
    expect(inspectEnvelope(undefined)).toEqual({ kind: "null" });
  });

  it("edge: nested envelope is unwrapped only one level (does not recurse)", () => {
    const input = { data: { data: "inner" } };
    const result = inspectEnvelope(input);
    expect(result.kind).toBe("envelope");
    if (result.kind === "envelope") {
      expect(result.value).toEqual({ data: "inner" });
    }
  });
});

describe("inspectEnvelope — narrowing guards", () => {
  it("isEnvelopeResult narrows the envelope branch", () => {
    const input = { data: { id: "x" }, meta: {} };
    const result = inspectEnvelope<{ id: string }>(input);
    expect(isEnvelopeResult(result)).toBe(true);
    if (isEnvelopeResult(result)) {
      expect(result.value).toEqual({ id: "x" });
    }
  });

  it("isNullResult narrows the null branch", () => {
    const result = inspectEnvelope(null);
    expect(isNullResult(result)).toBe(true);
  });

  it("isEnvelopeResult is false for non-envelope branches", () => {
    expect(isEnvelopeResult(inspectEnvelope(42))).toBe(false);
    expect(isEnvelopeResult(inspectEnvelope({ foo: "bar" }))).toBe(false);
    expect(isEnvelopeResult(inspectEnvelope(null))).toBe(false);
  });
});

describe("inspectEnvelope — type narrowing with generic parameter", () => {
  it("generic <T> preserves type at the call site", () => {
    interface User {
      id: string;
      email: string;
    }

    const input = { data: { id: "user-1", email: "u@example.com" } };
    const result = inspectEnvelope<User>(input);
    expect(result.kind).toBe("envelope");
    if (result.kind === "envelope") {
      expect(result.value).toEqual({ id: "user-1", email: "u@example.com" });
    }
  });
});

describe("inspectEnvelope — integration with customInstance", () => {
  let originalAdapter: unknown;
  let originalAxiosAdapter: unknown;

  beforeEach(() => {
    originalAdapter = customInstance.defaults.adapter;
    originalAxiosAdapter = axios.defaults.adapter;
  });

  afterEach(() => {
    (customInstance.defaults as { adapter?: unknown }).adapter =
      originalAdapter;
    (axios.defaults as { adapter?: unknown }).adapter = originalAxiosAdapter;
  });

  it("success interceptor passes the wrapped envelope through (does NOT unwrap)", async () => {
    originalAdapter = customInstance.defaults.adapter;
    originalAxiosAdapter = axios.defaults.adapter;

    customInstance.defaults.adapter = async (
      config: InternalAxiosRequestConfig,
    ) => {
      const url = config.url ?? "";
      if (url.includes("/users/me")) {
        return {
          data: {
            data: { id: "user-1", email: "u@example.com" },
            meta: { requestId: "req-1" },
          },
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      }
      throw new Error(`No fake route for ${url}`);
    };

    const response = await customInstance.request({
      url: "/api/v1/users/me",
    } as never);

    expect(response.data).toEqual({
      data: { id: "user-1", email: "u@example.com" },
      meta: { requestId: "req-1" },
    });
  });
});
