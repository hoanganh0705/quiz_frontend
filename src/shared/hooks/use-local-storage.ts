"use client";

import { useCallback, useRef, useSyncExternalStore } from "react";

import { logger } from "@/shared/log";

const listenersByKey = new Map<string, Set<() => void>>();

function emitLocalChange(key: string): void {
  const set = listenersByKey.get(key);
  if (!set) return;
  for (const listener of set) {
    listener();
  }
}

function subscribeToKey(key: string, listener: () => void): () => void {
  let set = listenersByKey.get(key);
  if (!set) {
    set = new Set();
    listenersByKey.set(key, set);
  }
  set.add(listener);

  if (typeof window === "undefined") {
    return () => {
      set.delete(listener);
      if (set.size === 0) {
        listenersByKey.delete(key);
      }
    };
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.storageArea !== window.localStorage || event.key !== key) return;
    listener();
  };

  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener("storage", handleStorage);
    set.delete(listener);
    if (set.size === 0) {
      listenersByKey.delete(key);
    }
  };
}

function readRawItem(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    logger.error("local-storage", `Error loading key "${key}"`, error);
    return null;
  }
}

function parseRawItem<T>(key: string, raw: string | null, fallback: T): T {
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch (error) {
    logger.error("local-storage", `Error loading key "${key}"`, error);
    return fallback;
  }
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const initialValueRef = useRef(initialValue);
  const cacheRef = useRef<{
    key: string;
    raw: string | null;
    value: T;
    initialized: boolean;
  }>({
    key,
    raw: null,
    value: initialValue,
    initialized: false,
  });

  const subscribe = useCallback(
    (onStoreChange: () => void) => subscribeToKey(key, onStoreChange),
    [key],
  );

  const getSnapshot = useCallback((): T => {
    const raw = readRawItem(key);
    if (
      cacheRef.current.initialized &&
      cacheRef.current.key === key &&
      cacheRef.current.raw === raw
    ) {
      return cacheRef.current.value;
    }

    const parsed = parseRawItem(key, raw, initialValueRef.current);
    cacheRef.current = {
      key,
      raw,
      value: parsed,
      initialized: true,
    };
    return parsed;
  }, [key]);

  const getServerSnapshot = useCallback((): T => initialValueRef.current, []);

  const storedValue = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      try {
        const current = parseRawItem(
          key,
          readRawItem(key),
          initialValueRef.current,
        );
        const valueToStore =
          typeof value === "function"
            ? (value as (prev: T) => T)(current)
            : value;

        if (typeof window !== "undefined") {
          const serialized = JSON.stringify(valueToStore);
          window.localStorage.setItem(key, serialized);
          cacheRef.current = {
            key,
            raw: serialized,
            value: valueToStore,
            initialized: true,
          };
          emitLocalChange(key);
        }
      } catch (error) {
        logger.error("local-storage", `Error setting key "${key}"`, error);
      }
    },
    [key],
  );

  const removeValue = useCallback(() => {
    try {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(key);
        cacheRef.current = {
          key,
          raw: null,
          value: initialValueRef.current,
          initialized: true,
        };
        emitLocalChange(key);
      }
    } catch (error) {
      logger.error("local-storage", `Error removing key "${key}"`, error);
    }
  }, [key]);

  return [storedValue, setValue, removeValue];
}
