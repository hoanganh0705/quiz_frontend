"use client";

import { memo, useCallback } from "react";

import { ArrowLeft, ArrowRight, User } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";

import { cn } from "@/shared/utils/merge-class-names";

import type { OnboardingProfile } from "@/features/onboarding/types";

interface ProfileSetupStepProps {
  profile: OnboardingProfile;
  onUpdateProfile: (profile: OnboardingProfile) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

const experienceLevels = [
  {
    value: "beginner",
    label: "Beginner",
    emoji: "🌱",
    description: "Start with approachable, easy-difficulty quizzes",
  },
  {
    value: "intermediate",
    label: "Intermediate",
    emoji: "🌿",
    description: "Balanced medium-difficulty challenges",
  },
  {
    value: "advanced",
    label: "Advanced",
    emoji: "🌳",
    description: "Tough hard-difficulty quizzes for veterans",
  },
] as const;

export const ProfileSetupStep = memo(function ProfileSetupStep({
  profile,
  onUpdateProfile,
  onNext,
  onBack,
}: ProfileSetupStepProps) {
  const updateField = useCallback(
    <K extends keyof OnboardingProfile>(
      field: K,
      value: OnboardingProfile[K],
    ) => {
      onUpdateProfile({ ...profile, [field]: value });
    },
    [profile, onUpdateProfile],
  );

  const canProceed = profile.displayName.trim().length >= 2;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl md:text-3xl font-bold text-foreground">
          Set up your profile
        </h2>
        <p className="text-muted-foreground">
          Choose your display name, bio, and preferred difficulty for
          recommendations
        </p>
      </div>

      <div className="space-y-6">
        {/* Display Name */}
        <div className="space-y-2">
          <Label htmlFor="displayName" className="text-sm font-medium">
            Display Name <span className="text-destructive">*</span>
          </Label>
          <div className="relative">
            <User
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="displayName"
              placeholder="Enter your display name"
              value={profile.displayName}
              onChange={(e) => updateField("displayName", e.target.value)}
              className="pl-10"
              maxLength={30}
              aria-required="true"
              aria-invalid={profile.displayName.trim().length < 2}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            This is how other players will see you ({profile.displayName.length}
            /30)
          </p>
        </div>

        {/* Bio */}
        <div className="space-y-2">
          <Label htmlFor="bio" className="text-sm font-medium">
            Bio (optional)
          </Label>
          <Textarea
            id="bio"
            placeholder="Tell others a bit about yourself..."
            value={profile.bio}
            onChange={(e) => updateField("bio", e.target.value)}
            maxLength={150}
            rows={3}
          />
          <p className="text-xs text-muted-foreground">
            {profile.bio.length}/150 characters
          </p>
        </div>

        {/* Experience Level — drives recommended quiz difficulty in the next step */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">
            Preferred quiz difficulty
          </Label>
          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            role="radiogroup"
            aria-label="Preferred quiz difficulty"
          >
            {experienceLevels.map((level) => {
              const isSelected = profile.experienceLevel === level.value;
              return (
                <button
                  key={level.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => updateField("experienceLevel", level.value)}
                  className={cn(
                    "p-4 rounded-xl border text-left transition-all",
                    "hover:border-brand/50",
                    isSelected
                      ? "border-brand bg-brand/10 ring-1 ring-brand"
                      : "border-border bg-card",
                  )}
                >
                  <span className="text-2xl block mb-2" aria-hidden="true">
                    {level.emoji}
                  </span>
                  <span className="font-semibold text-sm text-foreground block">
                    {level.label}
                  </span>
                  <span className="text-xs text-muted-foreground mt-1 block">
                    {level.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-4">
        <Button type="button" variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" aria-hidden="true" />
          Back
        </Button>
        <Button type="button" onClick={onNext} disabled={!canProceed}>
          Continue
          <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
});
