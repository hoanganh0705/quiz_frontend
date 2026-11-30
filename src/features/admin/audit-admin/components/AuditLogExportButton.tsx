"use client";

import { useCallback, useState } from "react";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/Button";

import type { AuditLogFilters } from "../types";

const EXPORT_FORMATS = ["csv", "json"] as const;
export type AuditExportFormat = (typeof EXPORT_FORMATS)[number];

export interface AuditLogExportButtonProps {
  filters?: AuditLogFilters;
  exportSupported?: boolean;
  onExport?: (
    format: AuditExportFormat,
    filters: AuditLogFilters,
  ) => Promise<void>;
}

export function AuditLogExportButton({
  filters = {},
  exportSupported = true,
  onExport,
}: AuditLogExportButtonProps): React.ReactElement {
  const [activeFormat, setActiveFormat] = useState<AuditExportFormat | null>(
    null,
  );
  const isExporting = activeFormat !== null;

  const handleExport = useCallback(
    async (format: AuditExportFormat) => {
      if (!exportSupported || isExporting || !onExport) return;
      try {
        setActiveFormat(format);
        await onExport(format, filters);
      } finally {
        setActiveFormat(null);
      }
    },
    [exportSupported, isExporting, onExport, filters],
  );

  if (!exportSupported) {
    return (
      <div
        className="flex flex-col items-start sm:items-end"
        data-testid="audit-log-export-button"
      >
        <Button
          variant="outline"
          size="sm"
          disabled
          className="gap-2 h-9 text-xs"
          data-testid="audit-log-export-trigger"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Export
        </Button>
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-2 shrink-0"
      data-testid="audit-log-export-button"
    >
      {EXPORT_FORMATS.map((format) => (
        <Button
          key={format}
          type="button"
          variant="outline"
          size="sm"
          disabled={isExporting || !onExport}
          onClick={() => void handleExport(format)}
          className="gap-1.5 h-9 px-3 text-xs uppercase"
          data-testid={`audit-log-export-${format}`}
          aria-label={`Export audit log as ${format.toUpperCase()}`}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          {activeFormat === format ? "Exporting…" : format.toUpperCase()}
        </Button>
      ))}
    </div>
  );
}
