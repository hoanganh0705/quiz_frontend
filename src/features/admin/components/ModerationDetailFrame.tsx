"use client";

import { useCallback, useEffect, useRef } from "react";

import { X } from "lucide-react";

import { Button } from "@/components/ui/Button";

import { cn } from "@/shared/utils/merge-class-names";

export interface ModerationDetailFrameProps {
  reportId: string;
  testIdPrefix: string;
  ariaLabel: string;
  title: string;
  subtitle: React.ReactNode;
  onClose: () => void;
  footerStatus: React.ReactNode;
  footerActions: (handleClose: () => void) => React.ReactNode;
  children: React.ReactNode | ((captureScroll: () => void) => React.ReactNode);
  className?: string;
}

export function ModerationDetailFrame({
  reportId,
  testIdPrefix,
  ariaLabel,
  title,
  subtitle,
  onClose,
  footerStatus,
  footerActions,
  children,
  className,
}: ModerationDetailFrameProps): React.ReactElement {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const captureScroll = useCallback(() => {
    const node = scrollRef.current;
    if (node === null) return;
    node.setAttribute("data-scroll-top", String(node.scrollTop));
  }, []);

  useEffect(() => {
    const node = scrollRef.current;
    if (node === null) return;
    const captured = node.getAttribute("data-scroll-top");
    if (typeof captured === "string" && captured.length > 0) {
      const value = Number(captured);
      if (!Number.isNaN(value)) {
        node.scrollTop = value;
      }
    }
    captureScroll();
  }, [captureScroll, reportId]);

  const handleClose = useCallback(() => {
    captureScroll();
    onClose();
  }, [captureScroll, onClose]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
      }
    },
    [handleClose],
  );

  return (
    <aside
      role="complementary"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      data-testid={`${testIdPrefix}-panel-${reportId}`}
      className={cn(
        "flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs",
        className,
      )}
    >
      <header
        className="flex items-start justify-between gap-3 border-b border-border bg-muted/20 px-5 py-3.5"
        data-testid={`${testIdPrefix}-header-${reportId}`}
      >
        <div className="flex flex-col gap-0.5 min-w-0">
          <h2 className="text-base font-semibold text-foreground truncate">
            {title}
          </h2>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Close detail panel"
          onClick={handleClose}
          data-testid={`${testIdPrefix}-close-${reportId}`}
          className="size-8 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
        >
          <X className="size-4" aria-hidden="true" />
        </Button>
      </header>

      <div
        ref={scrollRef}
        data-testid={`${testIdPrefix}-scroll-${reportId}`}
        className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4"
      >
        {typeof children === "function" ? children(captureScroll) : children}
      </div>

      <footer
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-border bg-muted/20 px-5 py-3.5"
        data-testid={`${testIdPrefix}-footer-${reportId}`}
      >
        <p className="text-xs text-muted-foreground">{footerStatus}</p>
        <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
          {footerActions(handleClose)}
        </div>
      </footer>
    </aside>
  );
}
