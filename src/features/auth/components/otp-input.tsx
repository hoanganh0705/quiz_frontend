"use client";

import { useRef } from "react";

import { cn } from "@/shared/utils/merge-class-names";

import type { ClipboardEvent, KeyboardEvent } from "react";

export const OTP_LENGTH = 6;

export interface OtpInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  idPrefix?: string;
  ariaDescribedBy?: string;
}

function sanitizeDigits(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, OTP_LENGTH);
}

export function OtpInput({
  value,
  onChange,
  disabled = false,
  hasError = false,
  idPrefix = "verify-otp",
  ariaDescribedBy,
}: OtpInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const normalized = sanitizeDigits(value);
  const digits = Array.from({ length: OTP_LENGTH }, (_, idx) => normalized[idx] ?? "");

  const focusIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(OTP_LENGTH - 1, index));
    inputRefs.current[clamped]?.focus();
  };

  const handleChange = (index: number, raw: string) => {
    const onlyDigits = raw.replace(/\D/g, "");
    if (!onlyDigits) {
      const next = [...digits];
      next[index] = "";
      onChange(next.join(""));
      return;
    }

    if (onlyDigits.length > 1) {
      const next = [...digits];
      for (let offset = 0; offset < onlyDigits.length && index + offset < OTP_LENGTH; offset += 1) {
        next[index + offset] = onlyDigits[offset] ?? "";
      }
      onChange(next.join(""));
      focusIndex(Math.min(index + onlyDigits.length, OTP_LENGTH - 1));
      return;
    }

    const next = [...digits];
    next[index] = onlyDigits;
    onChange(next.join(""));
    if (index < OTP_LENGTH - 1) {
      focusIndex(index + 1);
    }
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      if (digits[index]) {
        event.preventDefault();
        const next = [...digits];
        next[index] = "";
        onChange(next.join(""));
      } else if (index > 0) {
        event.preventDefault();
        const next = [...digits];
        next[index - 1] = "";
        onChange(next.join(""));
        focusIndex(index - 1);
      }
      return;
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusIndex(index - 1);
      return;
    }

    if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      focusIndex(index + 1);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = sanitizeDigits(event.clipboardData.getData("text"));
    if (!pasted) return;
    onChange(pasted);
    focusIndex(Math.min(pasted.length, OTP_LENGTH - 1));
  };

  return (
    <div
      className="flex items-center justify-center gap-2 sm:gap-3"
      role="group"
      aria-label="6-digit verification code"
      data-testid="otp-input-group"
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          id={`${idPrefix}-${index}`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={OTP_LENGTH}
          value={digit}
          disabled={disabled}
          aria-label={`Verification code digit ${index + 1} of ${OTP_LENGTH}`}
          aria-invalid={hasError}
          aria-describedby={ariaDescribedBy}
          data-testid={`otp-digit-${index}`}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => event.currentTarget.select()}
          className={cn(
            "h-12 w-11 sm:h-14 sm:w-12 rounded-lg border bg-background text-center font-mono text-xl font-semibold tabular-nums text-foreground transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50",
            hasError ? "border-destructive text-destructive" : "border-input",
          )}
        />
      ))}
    </div>
  );
}
