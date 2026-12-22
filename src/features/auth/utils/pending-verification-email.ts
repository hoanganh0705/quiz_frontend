const PENDING_VERIFICATION_EMAIL_KEY = "quizhub:pending_verification_email";

export function savePendingVerificationEmail(email: string): void {
  if (typeof window === "undefined") return;
  const trimmed = email.trim();
  if (!trimmed) return;
  try {
    window.sessionStorage.setItem(PENDING_VERIFICATION_EMAIL_KEY, trimmed);
  } catch {
    // Storage unavailable (e.g. private browsing quota) — fall back to manual email entry.
  }
}

export function readPendingVerificationEmail(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.sessionStorage.getItem(PENDING_VERIFICATION_EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
}

export function clearPendingVerificationEmail(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(PENDING_VERIFICATION_EMAIL_KEY);
  } catch {
    // Storage unavailable — nothing to clear.
  }
}
