import Image from "next/image";

import { cn } from "@/shared/utils/merge-class-names";

import type { ReactNode } from "react";

export interface AuthSplitLayoutProps {
  imageAlt: string;
  imageSrc?: string;
  asideLabel?: string;
  contentClassName?: string;
  children: ReactNode;
}

export function AuthSplitLayout({
  imageAlt,
  imageSrc = "/login.jpg",
  asideLabel = "Authentication visual",
  contentClassName,
  children,
}: AuthSplitLayoutProps) {
  return (
    <div className="min-h-screen flex bg-background bg-editorial-grid">
      {/* Left Side - Visual */}
      <aside
        className="hidden lg:flex lg:w-1/2 relative overflow-hidden p-5 bg-brutal-cyan-soft dark:bg-sidebar border-r-2 border-border"
        aria-label={asideLabel}
      >
        <div className="relative w-full h-full rounded-2xl border-[3px] border-border overflow-hidden brutal-shadow-lg bg-card">
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            sizes="(max-width: 1024px) 0vw, 50vw"
            className="object-cover"
            priority
          />
        </div>
      </aside>

      {/* Right Side - Form */}
      <main className="w-full lg:w-1/2 flex items-center justify-center px-5 sm:px-8 py-10 sm:py-12">
        <div
          className={cn(
            "w-full max-w-md space-y-8 rounded-2xl border-2 border-border bg-card p-6 sm:p-8 brutal-shadow-md",
            contentClassName,
          )}
        >
          {/* Mobile Brand */}
          <div className="lg:hidden flex items-center justify-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-border bg-brutal-yellow font-display text-lg font-extrabold text-sidebar-accent-foreground brutal-shadow-xs">
              Q
            </span>
            <h1 className="font-display text-2xl font-extrabold text-foreground">
              QuizHub
            </h1>
          </div>

          {children}
        </div>
      </main>
    </div>
  );
}
