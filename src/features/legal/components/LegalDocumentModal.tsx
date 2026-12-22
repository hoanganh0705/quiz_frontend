"use client";

import { Calendar, FileText, Info, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";

import { PRIVACY_POLICY_DOCUMENT } from "../data/privacy-policy";
import { TERMS_OF_SERVICE_DOCUMENT } from "../data/terms-of-service";

import type { LegalDocument } from "../types/legal-document.types";

export type LegalDocumentId = LegalDocument["id"];

export interface LegalDocumentModalProps {
  documentId: LegalDocumentId | null;
  onClose: () => void;
  onSelectDocument?: (id: LegalDocumentId) => void;
}

const DOCUMENTS: Record<LegalDocumentId, LegalDocument> = {
  terms: TERMS_OF_SERVICE_DOCUMENT,
  privacy: PRIVACY_POLICY_DOCUMENT,
};

export function LegalDocumentModal({
  documentId,
  onClose,
  onSelectDocument,
}: LegalDocumentModalProps) {
  const doc = documentId ? DOCUMENTS[documentId] : null;
  const HeaderIcon = doc?.id === "privacy" ? ShieldCheck : FileText;

  return (
    <Dialog
      open={doc !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="flex max-h-[85vh] flex-col gap-0 p-0 sm:max-w-3xl"
        data-testid={doc ? `legal-modal-${doc.id}` : "legal-modal"}
      >
        {doc ? (
          <>
            <DialogHeader className="border-b border-border px-6 pt-6 pb-4 text-left">
              {onSelectDocument ? (
                <div
                  className="mb-3 inline-flex w-fit items-center gap-1 rounded-lg border border-border bg-muted/40 p-1"
                  role="tablist"
                  aria-label="Legal documents"
                >
                  {(["terms", "privacy"] as const).map((id) => {
                    const active = doc.id === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onSelectDocument(id)}
                        className={
                          active
                            ? "rounded-md bg-background px-3 py-1 text-xs font-semibold text-foreground shadow-xs"
                            : "rounded-md px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                        }
                      >
                        {id === "terms" ? "Terms of Service" : "Privacy Policy"}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand">
                  <HeaderIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  {doc.badge}
                </span>
                <span className="inline-flex items-center rounded-full border border-border bg-muted/60 px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-muted-foreground">
                  {doc.version}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2 py-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  Effective {doc.effectiveDate}
                </span>
              </div>

              <DialogTitle className="pt-2 text-xl font-bold tracking-tight text-foreground">
                {doc.title}
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                {doc.subtitle}
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <section
                aria-labelledby={`${doc.id}-modal-summary`}
                className="space-y-3 rounded-xl border border-border bg-muted/20 p-4"
              >
                <h3
                  id={`${doc.id}-modal-summary`}
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  At a glance
                </h3>
                <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                  {doc.summaryPoints.map((point, index) => (
                    <li
                      key={index}
                      className="rounded-lg border border-border/70 bg-background p-3 text-xs leading-relaxed text-foreground"
                    >
                      <span className="mb-1 block font-mono text-[11px] font-semibold tabular-nums text-brand">
                        0{index + 1}
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
              </section>

              <div className="space-y-4">
                {doc.sections.map((section) => (
                  <section
                    key={section.id}
                    aria-labelledby={`${section.id}-modal-heading`}
                    className="space-y-3 rounded-xl border border-border bg-card p-4"
                  >
                    <div className="flex items-baseline gap-2.5 border-b border-border/60 pb-2">
                      <span className="font-mono text-xs font-semibold tabular-nums text-brand">
                        {section.number}
                      </span>
                      <h3
                        id={`${section.id}-modal-heading`}
                        className="text-base font-semibold tracking-tight text-foreground"
                      >
                        {section.title}
                      </h3>
                    </div>

                    <div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
                      {section.paragraphs.map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                      ))}
                    </div>

                    {section.bullets && section.bullets.length > 0 ? (
                      <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground marker:text-brand">
                        {section.bullets.map((bullet, index) => (
                          <li key={index}>{bullet}</li>
                        ))}
                      </ul>
                    ) : null}

                    {section.callout ? (
                      <div className="flex items-start gap-2.5 rounded-lg border border-brand/25 bg-brand/5 p-3 text-xs">
                        <Info
                          className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                        <div className="space-y-0.5">
                          <p className="font-semibold text-foreground">
                            {section.callout.label}
                          </p>
                          <p className="leading-relaxed text-muted-foreground">
                            {section.callout.body}
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </section>
                ))}
              </div>
            </div>

            <DialogFooter className="border-t border-border px-6 py-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Close
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
