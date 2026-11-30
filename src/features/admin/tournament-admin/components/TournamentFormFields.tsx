"use client";

import type React from "react";

import { DateTimeInput } from "@/components/primitives";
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

import { TournamentCategorySelect } from "./TournamentCategorySelect";
import { TOURNAMENT_DIFFICULTY_OPTIONS } from "./tournament-form-shared";

import type { TournamentFormState } from "./tournament-form-shared";

export interface TournamentFormFieldsProps {
  mode: "create" | "edit";
  state: TournamentFormState;
  touched: boolean;
  issuesByField: Partial<Record<keyof TournamentFormState, string>>;
  submitting: boolean;
  minStartDateTime: Date;
  parsedStartAt: Date | null;
  startAtHint: string;
  titlePlaceholder?: string;
  descriptionPlaceholder?: string;
  prizePlaceholder?: string;
  fallbackCategoryName?: string | null;
  onFieldChange: <K extends keyof TournamentFormState>(
    field: K,
    value: TournamentFormState[K],
  ) => void;
}

export function TournamentFormFields({
  mode,
  state,
  touched,
  issuesByField,
  submitting,
  minStartDateTime,
  parsedStartAt,
  startAtHint,
  titlePlaceholder,
  descriptionPlaceholder,
  prizePlaceholder,
  fallbackCategoryName,
  onFieldChange,
}: TournamentFormFieldsProps): React.ReactElement {
  const prefix = `tournament-${mode}`;

  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor={`${prefix}-title`}>
          Title
          <span className="ml-0.5 text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <Input
          id={`${prefix}-title`}
          name="title"
          required
          value={state.title}
          onChange={(event) => onFieldChange("title", event.target.value)}
          maxLength={255}
          placeholder={titlePlaceholder}
          aria-invalid={
            touched && issuesByField.title !== undefined ? "true" : "false"
          }
          aria-describedby={
            touched && issuesByField.title !== undefined
              ? `${prefix}-error-title`
              : undefined
          }
          data-testid={`${prefix}-input-title`}
        />
        {touched && issuesByField.title !== undefined ? (
          <p
            id={`${prefix}-error-title`}
            role="alert"
            className="text-xs text-destructive"
            data-testid={`${prefix}-error-title`}
          >
            {issuesByField.title}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${prefix}-description`}>Description</Label>
        <Textarea
          id={`${prefix}-description`}
          name="description"
          value={state.description}
          onChange={(event) => onFieldChange("description", event.target.value)}
          maxLength={2000}
          placeholder={descriptionPlaceholder}
          rows={3}
          aria-invalid={
            touched && issuesByField.description !== undefined
              ? "true"
              : "false"
          }
          aria-describedby={
            touched && issuesByField.description !== undefined
              ? `${prefix}-error-description`
              : undefined
          }
          data-testid={`${prefix}-input-description`}
        />
        {touched && issuesByField.description !== undefined ? (
          <p
            id={`${prefix}-error-description`}
            role="alert"
            className="text-xs text-destructive"
            data-testid={`${prefix}-error-description`}
          >
            {issuesByField.description}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${prefix}-difficulty`}>Difficulty</Label>
          <Select
            value={state.difficulty}
            onValueChange={(value) =>
              onFieldChange(
                "difficulty",
                value as TournamentFormState["difficulty"],
              )
            }
          >
            <SelectTrigger
              id={`${prefix}-difficulty`}
              className="w-full"
              data-testid={`${prefix}-input-difficulty`}
            >
              <SelectValue placeholder="Select difficulty" />
            </SelectTrigger>
            <SelectContent>
              {TOURNAMENT_DIFFICULTY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${prefix}-prize`}>Prize</Label>
          <Input
            id={`${prefix}-prize`}
            name="prize"
            value={state.prize}
            onChange={(event) => onFieldChange("prize", event.target.value)}
            maxLength={1000}
            placeholder={prizePlaceholder}
            aria-invalid={
              touched && issuesByField.prize !== undefined ? "true" : "false"
            }
            aria-describedby={
              touched && issuesByField.prize !== undefined
                ? `${prefix}-error-prize`
                : undefined
            }
            data-testid={`${prefix}-input-prize`}
          />
          {touched && issuesByField.prize !== undefined ? (
            <p
              id={`${prefix}-error-prize`}
              role="alert"
              className="text-xs text-destructive"
              data-testid={`${prefix}-error-prize`}
            >
              {issuesByField.prize}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${prefix}-startAt`}>
            Start time
            <span className="ml-0.5 text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <DateTimeInput
            id={`${prefix}-startAt`}
            name="startAt"
            required
            value={state.startAt}
            onChange={(nextValue) => onFieldChange("startAt", nextValue)}
            minDateTime={minStartDateTime}
            defaultHours={minStartDateTime.getHours()}
            defaultMinutes={minStartDateTime.getMinutes()}
            popoverAlign="start"
            ariaInvalid={
              touched && issuesByField.startAt !== undefined ? "true" : "false"
            }
            ariaDescribedBy={
              touched && issuesByField.startAt !== undefined
                ? `${prefix}-error-startAt`
                : `${prefix}-hint-startAt`
            }
            inputTestId={`${prefix}-input-startAt`}
            calendarButtonTestId={`${prefix}-calendar-startAt`}
            calendarButtonLabel="Choose start date and time"
          />
          <p
            id={`${prefix}-hint-startAt`}
            className="text-[11px] text-muted-foreground"
          >
            {startAtHint}
          </p>
          {touched && issuesByField.startAt !== undefined ? (
            <p
              id={`${prefix}-error-startAt`}
              role="alert"
              className="text-xs text-destructive"
              data-testid={`${prefix}-error-startAt`}
            >
              {issuesByField.startAt}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${prefix}-endAt`}>
            End time
            <span className="ml-0.5 text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <DateTimeInput
            id={`${prefix}-endAt`}
            name="endAt"
            required
            value={state.endAt}
            onChange={(nextValue) => onFieldChange("endAt", nextValue)}
            minDateTime={parsedStartAt ?? minStartDateTime}
            defaultHours={
              parsedStartAt !== null ? (parsedStartAt.getHours() + 2) % 24 : 12
            }
            defaultMinutes={parsedStartAt?.getMinutes() ?? 0}
            popoverAlign="end"
            ariaInvalid={
              touched && issuesByField.endAt !== undefined ? "true" : "false"
            }
            ariaDescribedBy={
              touched && issuesByField.endAt !== undefined
                ? `${prefix}-error-endAt`
                : `${prefix}-hint-endAt`
            }
            inputTestId={`${prefix}-input-endAt`}
            calendarButtonTestId={`${prefix}-calendar-endAt`}
            calendarButtonLabel="Choose end date and time"
          />
          <p
            id={`${prefix}-hint-endAt`}
            className="text-[11px] text-muted-foreground"
          >
            Must be after start time (YYYY-MM-DD HH:mm).
          </p>
          {touched && issuesByField.endAt !== undefined ? (
            <p
              id={`${prefix}-error-endAt`}
              role="alert"
              className="text-xs text-destructive"
              data-testid={`${prefix}-error-endAt`}
            >
              {issuesByField.endAt}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${prefix}-maxParticipants`}>Max participants</Label>
          <Input
            id={`${prefix}-maxParticipants`}
            name="maxParticipants"
            type="number"
            min={2}
            value={state.maxParticipants}
            onChange={(event) =>
              onFieldChange("maxParticipants", event.target.value)
            }
            placeholder="Unlimited"
            aria-invalid={
              touched && issuesByField.maxParticipants !== undefined
                ? "true"
                : "false"
            }
            aria-describedby={
              touched && issuesByField.maxParticipants !== undefined
                ? `${prefix}-error-maxParticipants`
                : undefined
            }
            data-testid={`${prefix}-input-maxParticipants`}
          />
          {touched && issuesByField.maxParticipants !== undefined ? (
            <p
              id={`${prefix}-error-maxParticipants`}
              role="alert"
              className="text-xs text-destructive"
              data-testid={`${prefix}-error-maxParticipants`}
            >
              {issuesByField.maxParticipants}
            </p>
          ) : null}
        </div>

        <TournamentCategorySelect
          id={`${prefix}-categoryId`}
          value={state.categoryId}
          onChange={(categoryId) => onFieldChange("categoryId", categoryId)}
          disabled={submitting}
          fallbackLabel={fallbackCategoryName}
          errorMessage={touched ? issuesByField.categoryId : undefined}
          errorId={`${prefix}-error-categoryId`}
          testId={`${prefix}-input-categoryId`}
          errorTestId={`${prefix}-error-categoryId`}
        />
      </div>
    </>
  );
}
