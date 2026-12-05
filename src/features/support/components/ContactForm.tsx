"use client";

import { useEffect, useRef, useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Send } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import {
  isSupportCategoryId,
  SUPPORT_CATEGORIES,
  SUPPORT_CATEGORY_IDS,
} from "@/features/support/constants/categories";
import { useSubmitContactForm } from "@/features/support/hooks/useSubmitContactForm";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";

const contactFormSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be less than 100 characters"),
  email: z.string().email("Please enter a valid email address"),
  subject: z
    .string()
    .min(5, "Subject must be at least 5 characters")
    .max(200, "Subject must be less than 200 characters"),
  category: z.enum(SUPPORT_CATEGORY_IDS, {
    message: "Please select a category",
  }),
  message: z
    .string()
    .min(20, "Message must be at least 20 characters")
    .max(2000, "Message must be less than 2000 characters"),
});

type ContactFormData = z.infer<typeof contactFormSchema>;

export function ContactForm({ category }: { category?: string } = {}) {
  const toast = useToast();
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const successTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
    },
  });

  const selectedCategory = watch("category");
  const messageText = watch("message") || "";

  useEffect(() => {
    if (category && isSupportCategoryId(category)) {
      setValue("category", category, { shouldValidate: true });
    }
  }, [category, setValue]);

  useEffect(() => {
    return () => {
      if (successTimeoutRef.current !== null) {
        clearTimeout(successTimeoutRef.current);
      }
    };
  }, []);

  const {
    mutateAsync: submitMutation,
    isPending: isSubmitting,
    error: submitError,
  } = useSubmitContactForm();

  const onSubmit = async (data: ContactFormData) => {
    try {
      await submitMutation({
        name: data.name,
        email: data.email,
        subject: data.subject,
        category: data.category,
        message: data.message,
      });

      setSubmitSuccess(true);
      reset();
      toast.success(
        "Support request sent",
        "We'll get back to you as soon as possible.",
      );

      if (successTimeoutRef.current !== null) {
        clearTimeout(successTimeoutRef.current);
      }
      successTimeoutRef.current = setTimeout(() => {
        setSubmitSuccess(false);
        successTimeoutRef.current = null;
      }, 5000);
    } catch (err) {
      setSubmitSuccess(false);
      pushErrorToast(toast, err, "Couldn't send support request");
    }
  };

  return (
    <div className="space-y-8 rounded-xl border border-border/80 bg-card p-6 shadow-xs sm:p-8">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-bold text-foreground">Contact Support</h2>
      </div>

      <form className="space-y-6" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-foreground font-medium">
              Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="name"
              placeholder="Your name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "name-error" : undefined}
              {...register("name")}
              className={`bg-transparent text-foreground placeholder:text-muted-foreground ${
                errors.name
                  ? "border-destructive focus-visible:border-destructive"
                  : "border-border"
              }`}
            />
            {errors.name ? (
              <p
                id="name-error"
                className="text-destructive text-sm"
                role="alert"
              >
                {errors.name.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email" className="text-foreground font-medium">
              Email <span className="text-destructive">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="your.email@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
              {...register("email")}
              className={`bg-transparent text-foreground placeholder:text-muted-foreground ${
                errors.email
                  ? "border-destructive focus-visible:border-destructive"
                  : "border-border"
              }`}
            />
            {errors.email ? (
              <p
                id="email-error"
                className="text-destructive text-sm"
                role="alert"
              >
                {errors.email.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="subject" className="text-foreground font-medium">
              Subject <span className="text-destructive">*</span>
            </Label>
            <Input
              id="subject"
              placeholder="Brief description of your issue"
              aria-invalid={Boolean(errors.subject)}
              aria-describedby={errors.subject ? "subject-error" : undefined}
              {...register("subject")}
              className={`bg-transparent text-foreground placeholder:text-muted-foreground ${
                errors.subject
                  ? "border-destructive focus-visible:border-destructive"
                  : "border-border"
              }`}
            />
            {errors.subject ? (
              <p
                id="subject-error"
                className="text-destructive text-sm"
                role="alert"
              >
                {errors.subject.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="category" className="text-foreground font-medium">
              Category <span className="text-destructive">*</span>
            </Label>
            <Select
              value={selectedCategory || undefined}
              onValueChange={(value) => {
                if (isSupportCategoryId(value)) {
                  setValue("category", value, { shouldValidate: true });
                }
              }}
            >
              <SelectTrigger
                id="category"
                aria-invalid={Boolean(errors.category)}
                aria-describedby={
                  errors.category ? "category-error" : undefined
                }
                className={`w-full bg-transparent text-foreground ${
                  errors.category
                    ? "border-destructive focus-visible:border-destructive"
                    : "border-border"
                }`}
              >
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                {SUPPORT_CATEGORIES.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category ? (
              <p
                id="category-error"
                className="text-destructive text-sm"
                role="alert"
              >
                {errors.category.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="message" className="text-foreground font-medium">
              Message <span className="text-destructive">*</span>
            </Label>
            <span
              id="message-help"
              className="font-mono tabular-nums text-xs text-muted-foreground"
            >
              {messageText.length} / 2000 (min. 20)
            </span>
          </div>
          <Textarea
            id="message"
            placeholder="Please describe your issue in detail (minimum 20 characters)"
            rows={8}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={
              errors.message ? "message-error message-help" : "message-help"
            }
            {...register("message")}
            className={`resize-none bg-transparent text-foreground placeholder:text-muted-foreground ${
              errors.message
                ? "border-destructive focus-visible:border-destructive"
                : "border-border"
            }`}
          />
          {errors.message ? (
            <p
              id="message-error"
              className="text-destructive text-sm"
              role="alert"
            >
              {errors.message.message}
            </p>
          ) : null}
        </div>

        {submitSuccess ? (
          <div
            className="p-4 bg-success/10 border border-success/20 rounded-lg"
            role="status"
            aria-live="polite"
          >
            <p className="text-success text-sm font-medium">
              Your message has been submitted successfully. We&apos;ll get back
              to you soon.
            </p>
          </div>
        ) : null}

        {submitError ? (
          <div
            className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg"
            role="alert"
            aria-live="assertive"
          >
            <p className="text-destructive text-sm font-medium">
              Failed to submit your message. Please try again or email us
              directly at support@quizhub.com.
            </p>
          </div>
        ) : null}

        <Button
          type="submit"
          disabled={isSubmitting}
          className="px-8 shadow-xs transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0"
        >
          {isSubmitting ? (
            <>
              <Loader2
                className="w-4 h-4 mr-2 animate-spin"
                aria-hidden="true"
              />
              Submitting...
            </>
          ) : (
            <>
              <Send className="w-4 h-4 mr-2" aria-hidden="true" />
              Submit Request
            </>
          )}
        </Button>
      </form>
    </div>
  );
}
