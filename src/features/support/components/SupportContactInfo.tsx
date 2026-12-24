"use client";

import { Clock, Mail, RotateCw, ShieldCheck, Sparkles } from "lucide-react";

import { useSupportInfo } from "@/features/support/hooks/useSupportInfo";

import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

import type React from "react";

export function SupportContactInfo(): React.ReactElement {
  const { data: info, isLoading, isError, refetch } = useSupportInfo();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border-2 border-border bg-card p-5 brutal-shadow-sm space-y-4">
        <h3 className="font-display text-lg font-extrabold text-foreground">
          Direct Channels
        </h3>

        {isLoading ? (
          <div className="space-y-3.5" aria-busy="true" aria-label="Loading support details">
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        ) : isError || !info ? (
          <div className="space-y-2 text-xs text-muted-foreground" role="status">
            <p>Unable to load support channel details right now.</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void refetch()}
            >
              <RotateCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex size-9 items-center justify-center rounded-xl border-2 border-border bg-brutal-cyan text-sidebar-accent-foreground shrink-0 mt-0.5">
                <Mail className="h-4 w-4 stroke-[2.25]" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-muted-foreground">
                  Email
                </p>
                <a
                  href={`mailto:${info.email}`}
                  className="block break-all text-sm font-bold text-foreground hover:text-brand transition-colors"
                >
                  {info.email}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex size-9 items-center justify-center rounded-xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground shrink-0 mt-0.5">
                <Clock className="h-4 w-4 stroke-[2.25]" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-muted-foreground">
                  Response SLA
                </p>
                <p className="text-sm font-bold text-foreground">
                  {info.responseSla}
                </p>
                <p className="text-xs text-muted-foreground">
                  {info.businessHours}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex size-9 items-center justify-center rounded-xl border-2 border-border bg-brand text-brand-foreground shrink-0 mt-0.5">
                <ShieldCheck className="h-4 w-4 stroke-[2.25]" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-muted-foreground">
                  Account Security
                </p>
                <p className="text-xs text-muted-foreground">
                  {info.securityNotice}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border-2 border-border bg-brutal-yellow-soft p-5 brutal-shadow-xs space-y-2">
        <div className="flex items-center gap-2 font-display text-sm font-extrabold text-foreground">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>Need Instant Help?</span>
        </div>
        <p className="text-xs text-foreground-secondary leading-relaxed">
          Most account and gameplay questions are answered instantly in our
          Frequently Asked Questions section.
        </p>
      </div>
    </div>
  );
}
