/**
 * `HowItWorks` — three-step "how the platform works" explainer.
 */

import { howItWorksData } from "@/features/marketing/constants/howItWorks";
import { Layers, BrainCircuit, Trophy } from "lucide-react";

const STEP_ICONS = [Layers, BrainCircuit, Trophy];
const STEP_ACCENTS = [
  "bg-accent text-foreground",
  "bg-brutal-yellow text-sidebar-accent-foreground",
  "bg-brutal-blue-soft text-foreground",
];

export default function HowItWorks() {
  return (
    <section className="w-full space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            How It Works
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Jump straight into competitive knowledge games or create your own in
            three simple steps.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border-2 border-border bg-card px-4 py-1.5 text-xs font-bold text-foreground">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 border border-border shrink-0" />
          <span>Global community of quiz creators &amp; competitors</span>
        </div>
      </div>

      <div className="grid w-full gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {howItWorksData.map((item, index) => {
          const Icon = STEP_ICONS[index] ?? Layers;
          const accentClass = STEP_ACCENTS[index % STEP_ACCENTS.length];
          return (
            <div
              key={item.id}
              className="relative flex flex-col overflow-hidden rounded-2xl border-2 border-border bg-card brutal-shadow-sm"
              data-testid="how-it-works-card"
            >
              <div
                className={`flex items-center justify-between w-full border-b-2 border-border px-5 py-3.5 ${accentClass}`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-border bg-card text-foreground">
                  <Icon className="h-5 w-5 stroke-[2.25]" aria-hidden="true" />
                </div>
                <span className="rounded-full bg-card border-2 border-border px-3 py-0.5 text-xs font-mono font-extrabold text-foreground tabular-nums">
                  Step {index + 1}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-lg font-extrabold text-foreground mb-1.5">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
