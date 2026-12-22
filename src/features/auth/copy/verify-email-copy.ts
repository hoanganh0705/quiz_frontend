const COPY: Readonly<Record<string, string>> = Object.freeze({
  "verify.idle.title": "Verify your email",
  "verify.idle.body":
    "Enter the 6-digit verification code we sent to your email address. The code expires in 10 minutes.",
  "verify.idle.emailLabel": "Email address",
  "verify.idle.emailPlaceholder": "you@example.com",
  "verify.idle.codeLabel": "6-digit verification code",
  "verify.idle.submitLabel": "Verify email",
  "verify.loading.title": "Verifying your email",
  "verify.loading.body": "Checking your verification code…",
  "verify.acknowledgement.title": "Email verified!",
  "verify.acknowledgement.body":
    "Your email address has been verified. You can now sign in to your account.",
  "verify.acknowledgement.action": "Continue to sign in.",
  "verify.acknowledgement.loginLabel": "Go to Sign in",

  "verify.error.invalid_otp":
    "That verification code is invalid. Check the code and try again, or request a new one.",
  "verify.error.expired_otp":
    "Your verification code has expired. Request a new code below.",
  "verify.error.max_attempts":
    "Too many incorrect attempts. This code is no longer valid — please request a new code.",
  "verify.error.rate_limited":
    "Too many verification attempts. Please wait a moment before trying again.",
  "verify.error.server":
    "We couldn't verify your email right now. Please try again in a moment.",

  "resend.loading": "Sending…",
  "resend.idle.buttonLabel": "Resend code",
  "resend.idle.help": "Didn't receive a code?",
  "resend.acknowledgement.title": "Code sent",
  "resend.acknowledgement.body":
    "If the address you entered is eligible, a new 6-digit verification code has been sent.",
  "resend.error.rate_limited":
    "Too many requests. Please wait a moment before requesting another code.",
  "resend.error.server":
    "We could not send a new verification code. Please try again in a moment.",
  "resend.cooldown.message": "You can request a new code in {seconds}s.",
});

export const verifyEmailCopy = {
  verify: {
    idle: {
      title: COPY["verify.idle.title"],
      body: COPY["verify.idle.body"],
      emailLabel: COPY["verify.idle.emailLabel"],
      emailPlaceholder: COPY["verify.idle.emailPlaceholder"],
      codeLabel: COPY["verify.idle.codeLabel"],
      submitLabel: COPY["verify.idle.submitLabel"],
    },
    loading: {
      title: COPY["verify.loading.title"],
      body: COPY["verify.loading.body"],
    },
    acknowledgement: {
      title: COPY["verify.acknowledgement.title"],
      body: COPY["verify.acknowledgement.body"],
      action: COPY["verify.acknowledgement.action"],
      loginLabel: COPY["verify.acknowledgement.loginLabel"],
    },
    error: {
      invalid_otp: COPY["verify.error.invalid_otp"],
      expired_otp: COPY["verify.error.expired_otp"],
      max_attempts: COPY["verify.error.max_attempts"],
      rate_limited: COPY["verify.error.rate_limited"],
      server: COPY["verify.error.server"],
    },
  },
  resend: {
    loading: COPY["resend.loading"],
    idle: {
      buttonLabel: COPY["resend.idle.buttonLabel"],
      help: COPY["resend.idle.help"],
    },
    acknowledgement: {
      title: COPY["resend.acknowledgement.title"],
      body: COPY["resend.acknowledgement.body"],
    },
    error: {
      rate_limited: COPY["resend.error.rate_limited"],
      server: COPY["resend.error.server"],
    },
    cooldown: {
      message: COPY["resend.cooldown.message"],
    },
  },
} as const;

export const COPY_KEYS = {
  verify: {
    idle: {
      title: "verify.idle.title" as const,
      body: "verify.idle.body" as const,
      emailLabel: "verify.idle.emailLabel" as const,
      emailPlaceholder: "verify.idle.emailPlaceholder" as const,
      codeLabel: "verify.idle.codeLabel" as const,
      submitLabel: "verify.idle.submitLabel" as const,
    },
    loading: {
      title: "verify.loading.title" as const,
      body: "verify.loading.body" as const,
    },
    acknowledgement: {
      title: "verify.acknowledgement.title" as const,
      body: "verify.acknowledgement.body" as const,
      action: "verify.acknowledgement.action" as const,
      loginLabel: "verify.acknowledgement.loginLabel" as const,
    },
    error: {
      invalid_otp: "verify.error.invalid_otp" as const,
      expired_otp: "verify.error.expired_otp" as const,
      max_attempts: "verify.error.max_attempts" as const,
      rate_limited: "verify.error.rate_limited" as const,
      server: "verify.error.server" as const,
    },
  },
  resend: {
    loading: "resend.loading" as const,
    idle: {
      buttonLabel: "resend.idle.buttonLabel" as const,
      help: "resend.idle.help" as const,
    },
    acknowledgement: {
      title: "resend.acknowledgement.title" as const,
      body: "resend.acknowledgement.body" as const,
    },
    error: {
      rate_limited: "resend.error.rate_limited" as const,
      server: "resend.error.server" as const,
    },
    cooldown: {
      message: "resend.cooldown.message" as const,
    },
  },
} as const;

export function resolveCopy(key: string): string {
  return COPY[key] ?? "";
}

export function resolveCooldown(seconds: number): string {
  const template = COPY["resend.cooldown.message"];
  const safe = Math.max(0, Math.floor(seconds));
  return template.replace("{seconds}", String(safe));
}

export function verifyAcknowledgementSnapshot(): string {
  return COPY["verify.acknowledgement.body"];
}

export function resendAcknowledgementSnapshot(): string {
  return COPY["resend.acknowledgement.body"];
}
