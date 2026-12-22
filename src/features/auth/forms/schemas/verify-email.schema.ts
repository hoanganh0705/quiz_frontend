import { z } from "zod";

export const verifyEmailOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .max(255, "Email address must be 255 characters or fewer.")
    .email("Enter a valid email address."),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit verification code."),
});

export type VerifyEmailOtpFormValues = z.infer<typeof verifyEmailOtpSchema>;
