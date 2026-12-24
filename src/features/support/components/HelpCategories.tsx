"use client";

import type { ComponentType } from "react";

import {
  CreditCard,
  HelpCircle,
  PlusCircle,
  Settings,
  Shield,
  User,
} from "lucide-react";

import {
  SUPPORT_CATEGORIES,
  type SupportCategoryId,
} from "@/features/support/constants/categories";

import { Button } from "@/components/ui/Button";

const CATEGORY_ICON_MAP: Readonly<
  Record<SupportCategoryId, ComponentType<{ className?: string }>>
> = {
  account: User,
  billing: CreditCard,
  "quiz-creation": PlusCircle,
  privacy: Shield,
  technical: Settings,
  general: HelpCircle,
};

const FILTER_ITEMS = [
  { id: "all", label: "All Categories", icon: HelpCircle },
  ...SUPPORT_CATEGORIES.map((category) => ({
    id: category.id,
    label: category.label,
    icon: CATEGORY_ICON_MAP[category.id],
  })),
] as const;

interface HelpCategoriesProps {
  activeCategory: string;
  onCategoryChange: (category: string) => void;
}

export function HelpCategories({
  activeCategory,
  onCategoryChange,
}: HelpCategoriesProps) {
  return (
    <div className="rounded-2xl border-2 border-border bg-card p-4 brutal-shadow-sm sm:p-5">
      <h2 className="mb-3 font-mono text-xs font-extrabold uppercase tracking-wider text-muted-foreground lg:mb-4">
        Help Categories
      </h2>
      <nav
        className="flex gap-2 overflow-x-auto pt-1 pb-2 px-1 -mx-1 scrollbar-none lg:flex-col lg:space-y-1.5 lg:overflow-visible lg:p-0 lg:m-0"
        role="navigation"
        aria-label="Help categories"
      >
        {FILTER_ITEMS.map((category) => {
          const Icon = category.icon;
          const isActive = activeCategory === category.id;
          return (
            <Button
              key={category.id}
              type="button"
              variant={isActive ? "secondary" : "ghost"}
              size="sm"
              onClick={() => onCategoryChange(category.id)}
              aria-pressed={isActive}
              className={`h-10 shrink-0 justify-start gap-2.5 rounded-full px-3.5 text-sm font-bold whitespace-nowrap lg:w-full lg:min-w-0 ${
                isActive
                  ? "text-sidebar-accent-foreground"
                  : "text-foreground/85 hover:bg-accent hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0 stroke-[2.25]" aria-hidden="true" />
              <span className="truncate">{category.label}</span>
            </Button>
          );
        })}
      </nav>
    </div>
  );
}
