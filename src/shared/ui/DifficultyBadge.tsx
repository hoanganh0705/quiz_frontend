import { Badge } from "@/components/ui/Badge";

import { cn } from "@/shared/utils/merge-class-names";

export type DifficultyLevel = "easy" | "medium" | "hard";

export const DIFFICULTY_LEVELS: readonly DifficultyLevel[] = [
  "easy",
  "medium",
  "hard",
] as const;

export interface DifficultyStyleConfig {
  readonly label: string;
  readonly dot: string;
  readonly soft: string;
  readonly solid: string;
  readonly solidHover: string;
}

export const DIFFICULTY_STYLES: Readonly<
  Record<DifficultyLevel, DifficultyStyleConfig>
> = {
  easy: {
    label: "Easy",
    dot: "bg-emerald-500",
    soft: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-700/60 dark:border-emerald-400/50",
    solid: "bg-emerald-600 text-white border-border",
    solidHover: "hover:bg-emerald-600 hover:text-white",
  },
  medium: {
    label: "Medium",
    dot: "bg-amber-500",
    soft: "bg-amber-400/25 text-amber-900 dark:text-amber-300 border-amber-700/60 dark:border-amber-400/50",
    solid: "bg-amber-500 text-sidebar-accent-foreground border-border",
    solidHover: "hover:bg-amber-500 hover:text-sidebar-accent-foreground",
  },
  hard: {
    label: "Hard",
    dot: "bg-rose-500",
    soft: "bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-700/60 dark:border-rose-400/50",
    solid: "bg-rose-600 text-white border-border",
    solidHover: "hover:bg-rose-600 hover:text-white",
  },
} as const;

const FALLBACK_STYLE: DifficultyStyleConfig = {
  label: "",
  dot: "bg-muted-foreground",
  soft: "bg-muted text-muted-foreground border-border",
  solid: "bg-muted text-foreground",
  solidHover: "hover:bg-muted/80",
};

export function normalizeDifficulty(
  raw: string | null | undefined,
): DifficultyLevel | null {
  if (!raw) return null;
  const lower = raw.trim().toLowerCase();
  if (lower === "easy" || lower === "medium" || lower === "hard") {
    return lower;
  }
  return null;
}

export function getDifficultyStyle(
  difficulty: string | null | undefined,
): DifficultyStyleConfig {
  const normalized = normalizeDifficulty(difficulty);
  if (!normalized) return FALLBACK_STYLE;
  return DIFFICULTY_STYLES[normalized];
}

export interface DifficultyBadgeProps {
  difficulty: string;
  variant?: "soft" | "solid";
  asDiv?: boolean;
  className?: string;
}

export function DifficultyBadge({
  difficulty,
  variant = "soft",
  asDiv = false,
  className,
}: DifficultyBadgeProps) {
  const style = getDifficultyStyle(difficulty);
  const label = style.label || difficulty;
  const toneClass = variant === "solid" ? style.solid : style.soft;

  if (asDiv) {
    return (
      <div
        className={cn(
          "inline-flex items-center rounded-full border-2 px-2.5 py-0.5 text-xs font-bold capitalize",
          toneClass,
          className,
        )}
      >
        {label}
      </div>
    );
  }

  return (
    <Badge
      variant={variant === "solid" ? "default" : "outline"}
      className={cn("capitalize", toneClass, className)}
    >
      {label}
    </Badge>
  );
}
