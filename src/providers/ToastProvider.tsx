"use client";

import * as React from "react";
import { createPortal } from "react-dom";

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

export type ToastVariant = "default" | "error" | "success" | "warning" | "info";

export interface ToastEntry {
  id: string;
  title: string;
  body: string;
  durationMs: number;
  variant: ToastVariant;
}

export interface ToastPushInput {
  title: string;
  body: string;
  durationMs?: number;
  variant?: ToastVariant;
}

export interface ToastContextValue {
  push: (entry: ToastPushInput) => string;
  dismiss: (id: string) => void;
  error: (title: string, body?: string, durationMs?: number) => string;
  success: (title: string, body?: string, durationMs?: number) => string;
  warning: (title: string, body?: string, durationMs?: number) => string;
  info: (title: string, body?: string, durationMs?: number) => string;
}

export const DEFAULT_TOAST_DURATION_MS = 5000;

export const TOAST_VARIANT_DURATIONS: Readonly<Record<ToastVariant, number>> = {
  default: DEFAULT_TOAST_DURATION_MS,
  error: 6000,
  warning: 5500,
  success: 4000,
  info: 4500,
};

export const MAX_VISIBLE_TOASTS = 4;

export const TOAST_DEDUP_WINDOW_MS = 1500;

const NOOP_CONTEXT: ToastContextValue = {
  push: () => "",
  dismiss: () => undefined,
  error: () => "",
  success: () => "",
  warning: () => "",
  info: () => "",
};

const ToastContext = React.createContext<ToastContextValue>(NOOP_CONTEXT);

export function useToast(): ToastContextValue {
  return React.useContext(ToastContext);
}

export interface ToastProviderProps {
  children: React.ReactNode;
}

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

interface RecentToastRecord {
  id: string;
  pushedAt: number;
}

function buildDedupKey(
  variant: ToastVariant,
  title: string,
  body: string,
): string {
  return `${variant}::${title.trim()}::${body.trim()}`;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = React.useState<ToastEntry[]>([]);
  const timersRef = React.useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const recentRef = React.useRef<Map<string, RecentToastRecord>>(new Map());
  const keyByIdRef = React.useRef<Map<string, string>>(new Map());

  const clearToastTracking = React.useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    const key = keyByIdRef.current.get(id);
    if (key) {
      keyByIdRef.current.delete(id);
      const recent = recentRef.current.get(key);
      if (recent?.id === id) {
        recentRef.current.delete(key);
      }
    }
  }, []);

  const dismiss = React.useCallback(
    (id: string) => {
      clearToastTracking(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    },
    [clearToastTracking],
  );

  const scheduleDismiss = React.useCallback(
    (id: string, durationMs: number) => {
      const existing = timersRef.current.get(id);
      if (existing) {
        clearTimeout(existing);
      }
      const timer = setTimeout(() => {
        dismiss(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [dismiss],
  );

  const push = React.useCallback(
    (entry: ToastPushInput): string => {
      const variant: ToastVariant = entry.variant ?? "default";
      const durationMs =
        typeof entry.durationMs === "number" && entry.durationMs > 0
          ? entry.durationMs
          : TOAST_VARIANT_DURATIONS[variant];
      const dedupKey = buildDedupKey(variant, entry.title, entry.body);
      const now = Date.now();
      const recent = recentRef.current.get(dedupKey);

      if (
        recent &&
        now - recent.pushedAt < TOAST_DEDUP_WINDOW_MS &&
        timersRef.current.has(recent.id)
      ) {
        recentRef.current.set(dedupKey, { id: recent.id, pushedAt: now });
        scheduleDismiss(recent.id, durationMs);
        return recent.id;
      }

      const id = `toast-${now}-${Math.random().toString(36).slice(2, 8)}`;
      const nextEntry: ToastEntry = {
        id,
        title: entry.title,
        body: entry.body,
        durationMs,
        variant,
      };

      recentRef.current.set(dedupKey, { id, pushedAt: now });
      keyByIdRef.current.set(id, dedupKey);
      scheduleDismiss(id, durationMs);

      setToasts((prev) => {
        const combined = [...prev, nextEntry];
        if (combined.length <= MAX_VISIBLE_TOASTS) {
          return combined;
        }
        const overflow = combined.length - MAX_VISIBLE_TOASTS;
        const evicted = combined.slice(0, overflow);
        for (const item of evicted) {
          clearToastTracking(item.id);
        }
        return combined.slice(overflow);
      });

      return id;
    },
    [clearToastTracking, scheduleDismiss],
  );

  const error = React.useCallback(
    (title: string, body = "", durationMs?: number) =>
      push({ title, body, durationMs, variant: "error" }),
    [push],
  );

  const success = React.useCallback(
    (title: string, body = "", durationMs?: number) =>
      push({ title, body, durationMs, variant: "success" }),
    [push],
  );

  const warning = React.useCallback(
    (title: string, body = "", durationMs?: number) =>
      push({ title, body, durationMs, variant: "warning" }),
    [push],
  );

  const info = React.useCallback(
    (title: string, body = "", durationMs?: number) =>
      push({ title, body, durationMs, variant: "info" }),
    [push],
  );

  React.useEffect(() => {
    const timers = timersRef.current;
    const recent = recentRef.current;
    const keys = keyByIdRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
      recent.clear();
      keys.clear();
    };
  }, []);

  const value = React.useMemo<ToastContextValue>(
    () => ({ push, dismiss, error, success, warning, info }),
    [push, dismiss, error, success, warning, info],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export interface ToastViewportProps {
  toasts: readonly ToastEntry[];
  onDismiss: (id: string) => void;
}

function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  const isClient = useIsClient();

  if (!isClient) return null;
  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed top-[calc(var(--app-header-height,0px)+env(safe-area-inset-top,0px)+0.75rem)] inset-x-3 mx-auto sm:inset-x-auto sm:right-[calc(env(safe-area-inset-right,0px)+1rem)] sm:mx-0 z-[100] pointer-events-none flex flex-col gap-2 w-auto max-w-md sm:w-[min(360px,calc(100vw-2rem))]"
      data-testid="toast-viewport"
      role="region"
      aria-label="Notifications"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} entry={toast} onDismiss={onDismiss} />
      ))}
    </div>,
    document.body,
  );
}

const VARIANT_STYLES: Readonly<
  Record<
    ToastVariant,
    {
      container: string;
      iconClass: string;
      role: "alert" | "status";
      ariaLive: "assertive" | "polite";
    }
  >
> = {
  default: {
    container: "border-border bg-card text-foreground",
    iconClass: "text-muted-foreground",
    role: "status",
    ariaLive: "polite",
  },
  error: {
    container: "border-destructive/40 bg-card text-foreground",
    iconClass: "text-destructive",
    role: "alert",
    ariaLive: "assertive",
  },
  warning: {
    container: "border-amber-500/40 bg-card text-foreground",
    iconClass: "text-amber-600 dark:text-amber-400",
    role: "alert",
    ariaLive: "polite",
  },
  success: {
    container: "border-emerald-500/40 bg-card text-foreground",
    iconClass: "text-emerald-600 dark:text-emerald-400",
    role: "status",
    ariaLive: "polite",
  },
  info: {
    container: "border-brand/40 bg-card text-foreground",
    iconClass: "text-brand",
    role: "status",
    ariaLive: "polite",
  },
};

function ToastVariantIcon({ variant }: { variant: ToastVariant }) {
  const iconClass = cn("h-4 w-4 shrink-0 mt-0.5", VARIANT_STYLES[variant].iconClass);

  switch (variant) {
    case "error":
      return <AlertCircle className={iconClass} aria-hidden="true" />;
    case "warning":
      return <AlertTriangle className={iconClass} aria-hidden="true" />;
    case "success":
      return <CheckCircle2 className={iconClass} aria-hidden="true" />;
    case "info":
      return <Info className={iconClass} aria-hidden="true" />;
    default:
      return null;
  }
}

interface ToastCardProps {
  entry: ToastEntry;
  onDismiss: (id: string) => void;
}

function ToastCard({ entry, onDismiss }: ToastCardProps) {
  const style = VARIANT_STYLES[entry.variant];

  return (
    <div
      role={style.role}
      aria-live={style.ariaLive}
      data-testid={`toast-${entry.id}`}
      data-toast-variant={entry.variant}
      className={cn(
        "pointer-events-auto flex items-start gap-2.5 rounded-xl border shadow-lg",
        "p-3 pr-2",
        style.container,
      )}
    >
      <ToastVariantIcon variant={entry.variant} />
      <div className="flex-1 min-w-0 space-y-1">
        <p className="text-sm font-semibold leading-snug">{entry.title}</p>
        {entry.body ? (
          <p className="text-xs text-muted-foreground leading-relaxed">
            {entry.body}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        data-testid={`toast-dismiss-${entry.id}`}
        className="rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors shrink-0"
        onClick={() => onDismiss(entry.id)}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
