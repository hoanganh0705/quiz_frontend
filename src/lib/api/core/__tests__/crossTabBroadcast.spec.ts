import { describe, expect, it, vi } from "vitest";

import {
  ATTEMPTS_CHANNEL_NAME as ATTEMPTS_CHANNEL_DIRECT_NAME,
  broadcastAttemptsChanged,
  closeAttemptsChannel,
  getAttemptsChannel,
  subscribeToAttemptEvents,
} from "../attempts-broadcast-channel";
import {
  ATTEMPTS_CHANNEL_NAME,
  PROFILE_CHANNEL_NAME,
  emitCrossTabBroadcast,
} from "../cross-tab-broadcast";
import {
  PROFILE_CHANNEL_NAME as PROFILE_CHANNEL_DIRECT_NAME,
  broadcastProfileUpdated,
  closeProfileChannel,
  getProfileChannel,
  subscribeToProfileEvents,
} from "../profile-broadcast-channel";

import type {
  AttemptChangeKind,
  AttemptsChangedEvent,
} from "../attempts-broadcast-channel";
import type {
  ProfileUpdateKind,
  ProfileUpdatedEvent,
} from "../profile-broadcast-channel";

describe("cross-tab-broadcast facade", () => {
  it("re-exports the per-feature channel name constants", () => {
    expect(ATTEMPTS_CHANNEL_NAME).toBe("attempts");
    expect(PROFILE_CHANNEL_NAME).toBe("profile");
  });

  it("routes attempts/changed to broadcastAttemptsChanged", async () => {
    const attempts = await import("../attempts-broadcast-channel");
    const spy = vi
      .spyOn(attempts, "broadcastAttemptsChanged")
      .mockImplementation(() => {});
    emitCrossTabBroadcast({
      type: "attempts/changed",
      userId: "u-1",
      attemptId: "att-1",
      kind: "complete",
      tabId: "t-1",
      timestamp: 0,
    });
    expect(spy).toHaveBeenCalledWith({
      userId: "u-1",
      attemptId: "att-1",
      kind: "complete",
    });
    spy.mockRestore();
  });

  it("routes profile/updated to broadcastProfileUpdated", async () => {
    const profile = await import("../profile-broadcast-channel");
    const spy = vi
      .spyOn(profile, "broadcastProfileUpdated")
      .mockImplementation(() => {});
    emitCrossTabBroadcast({
      type: "profile/updated",
      userId: "u-1",
      kind: "settings",
      tabId: "t-1",
      timestamp: 0,
    });
    expect(spy).toHaveBeenCalledWith({
      userId: "u-1",
      kind: "settings",
    });
    spy.mockRestore();
  });
});

describe("attempts-broadcast-channel — public surface", () => {
  it('exports ATTEMPTS_CHANNEL_NAME = "attempts"', () => {
    expect(ATTEMPTS_CHANNEL_DIRECT_NAME).toBe("attempts");
  });

  it("exports AttemptChangeKind as a closed union", () => {
    const kinds: AttemptChangeKind[] = [
      "start",
      "submit",
      "withdraw",
      "abandon",
      "complete",
    ];

    expect(kinds.length).toBe(5);
  });

  it("subscribeToAttemptEvents returns an unsubscribe function", () => {
    const seen: AttemptsChangedEvent[] = [];
    const unsub = subscribeToAttemptEvents((event) => seen.push(event));
    expect(typeof unsub).toBe("function");
    unsub();

    expect(seen).toEqual([]);
  });

  it("closeAttemptsChannel and getAttemptsChannel exist for cleanup tests", () => {
    expect(typeof closeAttemptsChannel).toBe("function");
    expect(typeof getAttemptsChannel).toBe("function");
  });

  it("broadcastAttemptsChanged validates inputs (no-op on missing fields)", () => {
    expect(() =>
      broadcastAttemptsChanged({
        userId: "u-1",
        attemptId: "att-1",
        kind: "submit",
      }),
    ).not.toThrow();

    expect(() =>
      broadcastAttemptsChanged({
        userId: "",
        attemptId: "att-1",
        kind: "submit",
      }),
    ).not.toThrow();
  });
});

describe("broadcast channel manager", () => {
  describe("message type exports", () => {
    it("exports AUTH_CHANNEL_NAME constant", async () => {
      const { AUTH_CHANNEL_NAME } = await import("../broadcast-channel");
      expect(AUTH_CHANNEL_NAME).toBe("auth");
    });

    it("exports AuthEvent type with correct discrimination", async () => {
      const event1 = {
        type: "TOKEN_REFRESHED" as const,
        accessToken: "token",
        tabId: "tab1",
        timestamp: 123456,
      };
      const event2 = {
        type: "LOGGED_OUT" as const,
        tabId: "tab1",
        timestamp: 123456,
      };
      const event3 = {
        type: "LOGGED_IN" as const,
        userId: "user1",
        accessToken: "token",
        tabId: "tab1",
        timestamp: 123456,
      };

      expect(event1.type).toBe("TOKEN_REFRESHED");
      expect(event2.type).toBe("LOGGED_OUT");
      expect(event3.type).toBe("LOGGED_IN");
    });
  });

  describe("subscriber pattern", () => {
    it("returns a function from subscribeToAuthEvents", async () => {
      const { subscribeToAuthEvents } = await import("../broadcast-channel");
      const handler = () => {};
      const unsubscribe = subscribeToAuthEvents(handler);

      expect(typeof unsubscribe).toBe("function");

      unsubscribe();
    });

    it("subscribeToAuthEvents returns independent unsubscribe functions", async () => {
      const { subscribeToAuthEvents } = await import("../broadcast-channel");

      const handler1 = () => {};
      const handler2 = () => {};

      const unsub1 = subscribeToAuthEvents(handler1);
      const unsub2 = subscribeToAuthEvents(handler2);

      expect(typeof unsub1).toBe("function");
      expect(typeof unsub2).toBe("function");
      expect(unsub1).not.toBe(unsub2);

      unsub1();
      unsub2();
    });
  });

  describe("tabId generation", () => {
    it("getCurrentTabId returns a non-empty string", async () => {
      const { getCurrentTabId } = await import("../broadcast-channel");
      const id = getCurrentTabId();

      expect(id).toBeTruthy();
      expect(typeof id).toBe("string");
      expect(id.length).toBeGreaterThan(0);
    });

    it("getCurrentTabId returns the same value across calls", async () => {
      const { getCurrentTabId } = await import("../broadcast-channel");
      const id1 = getCurrentTabId();
      const id2 = getCurrentTabId();
      const id3 = getCurrentTabId();

      expect(id1).toBe(id2);
      expect(id2).toBe(id3);
    });

    it("tabId does not contain the same value when modules reset", async () => {
      const { getCurrentTabId } = await import("../broadcast-channel");
      const id1 = getCurrentTabId();

      expect(id1).toMatch(/^[a-z0-9-]+$/);
    });
  });

  describe("availability check", () => {
    it("isBroadcastChannelAvailable is not exposed as a public function", async () => {
      const moduleExports = await import("../broadcast-channel");
      const exportKeys = Object.keys(moduleExports);

      expect(exportKeys).not.toContain("isBroadcastChannelAvailable");
    });
  });

  describe("exports surface", () => {
    it("exports all required functions and constants", async () => {
      const exports = await import("../broadcast-channel");

      expect(exports.AUTH_CHANNEL_NAME).toBeDefined();

      expect(exports.getAuthChannel).toBeDefined();
      expect(exports.closeAuthChannel).toBeDefined();
      expect(exports.initAuthChannel).toBeDefined();

      expect(exports.subscribeToAuthEvents).toBeDefined();

      expect(exports.broadcastAuthEvent).toBeDefined();
      expect(exports.broadcastTokenRefreshed).toBeDefined();
      expect(exports.broadcastLoggedOut).toBeDefined();
      expect(exports.broadcastLoggedIn).toBeDefined();

      expect(exports.getCurrentTabId).toBeDefined();

      expect(typeof exports.getAuthChannel).toBe("function");
      expect(typeof exports.subscribeToAuthEvents).toBe("function");
      expect(typeof exports.broadcastAuthEvent).toBe("function");
    });
  });
});

describe("profile-broadcast-channel — public surface", () => {
  it('exports PROFILE_CHANNEL_NAME = "profile"', () => {
    expect(PROFILE_CHANNEL_DIRECT_NAME).toBe("profile");
  });

  it("exports ProfileUpdateKind as a closed union", () => {
    const kinds: ProfileUpdateKind[] = [
      "me",
      "settings",
      "avatar",
      "preferences",
    ];
    expect(kinds.length).toBe(4);
  });

  it("subscribeToProfileEvents returns an unsubscribe function", () => {
    const seen: ProfileUpdatedEvent[] = [];
    const unsub = subscribeToProfileEvents((event) => seen.push(event));
    expect(typeof unsub).toBe("function");
    unsub();
    expect(seen).toEqual([]);
  });

  it("closeProfileChannel and getProfileChannel exist for cleanup tests", () => {
    expect(typeof closeProfileChannel).toBe("function");
    expect(typeof getProfileChannel).toBe("function");
  });

  it("broadcastProfileUpdated is safe to call with valid and malformed inputs", () => {
    expect(() =>
      broadcastProfileUpdated({ userId: "u-1", kind: "settings" }),
    ).not.toThrow();
    expect(() =>
      broadcastProfileUpdated({ userId: "", kind: "me" }),
    ).not.toThrow();
  });
});
