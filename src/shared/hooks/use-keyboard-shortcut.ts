"use client";

import { useEffect, useRef } from "react";

export interface ShortcutOptions {
  meta?: boolean;

  shift?: boolean;

  preventDefault?: boolean;

  enabled?: boolean;
}

interface CallbackEntry {
  callback: () => void;
  options: ShortcutOptions;
}

const keyCallbacks = new Map<string, Set<CallbackEntry>>();
let totalRegisteredEntries = 0;

function matchesModifiers(e: KeyboardEvent, options: ShortcutOptions): boolean {
  const needsMeta = options.meta ?? false;
  const needsShift = options.shift ?? false;

  const metaPressed = e.metaKey || e.ctrlKey;
  const shiftPressed = e.shiftKey;

  if (needsMeta && !metaPressed) return false;
  if (!needsMeta && metaPressed) return false;
  if (needsShift && !shiftPressed) return false;

  return true;
}

function handleGlobalKeyDown(e: KeyboardEvent): void {
  const target = e.target;
  if (
    target instanceof HTMLElement &&
    (target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable)
  ) {
    if (!(e.metaKey || e.ctrlKey)) return;
  }

  const entries = keyCallbacks.get(e.key.toLowerCase());
  if (!entries) return;

  entries.forEach((entry) => {
    if (matchesModifiers(e, entry.options)) {
      if (entry.options.preventDefault !== false) {
        e.preventDefault();
      }
      entry.callback();
    }
  });
}

function registerShortcutEntry(normalizedKey: string, entry: CallbackEntry): void {
  let set = keyCallbacks.get(normalizedKey);
  if (!set) {
    set = new Set();
    keyCallbacks.set(normalizedKey, set);
  }
  set.add(entry);

  if (totalRegisteredEntries === 0 && typeof window !== "undefined") {
    window.addEventListener("keydown", handleGlobalKeyDown);
  }
  totalRegisteredEntries += 1;
}

function unregisterShortcutEntry(
  normalizedKey: string,
  entry: CallbackEntry,
): void {
  const set = keyCallbacks.get(normalizedKey);
  if (!set || !set.delete(entry)) return;

  if (set.size === 0) {
    keyCallbacks.delete(normalizedKey);
  }

  totalRegisteredEntries = Math.max(0, totalRegisteredEntries - 1);
  if (totalRegisteredEntries === 0 && typeof window !== "undefined") {
    window.removeEventListener("keydown", handleGlobalKeyDown);
  }
}

export function useKeyboardShortcut(
  key: string,
  callback: () => void,
  options: ShortcutOptions = {},
): void {
  const { enabled = true, meta, shift, preventDefault } = options;
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return;

    const normalizedKey = key.toLowerCase();
    const entry: CallbackEntry = {
      callback: () => callbackRef.current(),
      options: { meta, shift, preventDefault, enabled },
    };

    registerShortcutEntry(normalizedKey, entry);

    return () => {
      unregisterShortcutEntry(normalizedKey, entry);
    };
  }, [key, enabled, meta, shift, preventDefault]);
}
