---
name: QuizHub
description: Play, Share, Earn — gamified social quiz platform
colors:
  arcade-violet: "oklch(0.52 0.20 270)"
  arcade-violet-hover: "oklch(0.46 0.20 270)"
  arcade-violet-dark: "oklch(0.50 0.20 270)"
  arcade-violet-dark-hover: "oklch(0.54 0.20 270)"
  cosmic-slate: "oklch(0.1363 0.0364 259.2)"
  cosmic-indigo: "oklch(0.2795 0.0368 260.03)"
  canvas-white: "oklch(1 0 0)"
  charcoal-fg: "oklch(0.2656 0 0)"
  text-white: "oklch(0.985 0 0)"
  muted-gray: "oklch(0.45 0 0)"
  arcade-emerald: "oklch(0.7 0.14 145)"
  arcade-amber: "oklch(0.7 0.13 80)"
  arcade-rose: "oklch(0.7 0.12 25)"
  border-hairline: "oklch(0.922 0 0)"
  border-dark: "oklch(0.5 0 0)"
typography:
  display:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.15
  headline:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.25
  title:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "JetBrains Mono, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.02em"
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "12px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.arcade-violet}"
    textColor: "{colors.text-white}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.arcade-violet-hover}"
  button-secondary:
    backgroundColor: "{colors.cosmic-indigo}"
    textColor: "{colors.text-white}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  card-default:
    backgroundColor: "{colors.canvas-white}"
    textColor: "{colors.charcoal-fg}"
    rounded: "{rounded.xl}"
    padding: "24px"
---

# Design System: QuizHub

<!-- impeccable:design-map -->
Name: QuizHub
Colors: primary: arcade-violet oklch(0.52 0.20 270); secondary: cosmic-indigo oklch(0.2795 0.0368 260.03); tertiary: arcade-emerald oklch(0.7 0.14 145) (+10 more in the sidecar)
Fonts: Outfit (display, headline, title, body); JetBrains Mono (label)
Type sizes: display 2.25rem, headline 1.75rem, title 1.25rem, body 0.875rem, label 0.75rem
Spacing: xs 4px, sm 8px, md 16px, lg 24px, xl 32px
Radius: sm 6px, md 8px, lg 10px, xl 12px, full 9999px
North Star: "The Playful Arcade"
Rules:
- The Spotlight Accent Rule. Arcade Violet is reserved for the primary interactive pathway and winning states; it covers less than 15% of any viewport to preserve its punch and authority.
- The Difficulty Triage Rule. Easy, Medium, and Hard difficulty colors must never be swapped or replaced with brand violet; they are cognitive invariants across cards, filters, and question badges.
- The Monospace Numeric Rule. Any number that counts down, increments, represents virtual currency, or marks an index must render in JetBrains Mono (`font-mono`) to prevent tabular layout shifts.
- The Ambient Lift Rule. Interactive cards must never remain static on hover; they subtly lift (-2px translateY) and emit a soft ambient glow to invite engagement.
Elevation:
- Card Rest: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)
- Interactive Lift: 0 10px 25px -5px oklch(0.65 0.15 270 / 0.15), 0 8px 10px -6px oklch(0.65 0.15 270 / 0.1)
- Floating Overlay: 0 20px 25px -5px rgb(0 0 0 / 0.2), 0 8px 10px -6px rgb(0 0 0 / 0.2)
Don't:
- Don't use generic corporate gray-on-gray styling or clinical data spreadsheets for quiz experiences.
- Don't clutter screens with childish novelty stickers, unreadable cartoon fonts, or unprompted confetti.
- Don't use Arcade Violet as a general background fill; it is strictly an interactive and celebratory accent.
- Don't hardcode raw hex values in component styling; always reference semantic tokens (`bg-background`, `text-foreground`, `border-border`, `bg-default`).
Do:
- Do format all timers, question counts, scores, and XP values in JetBrains Mono (`font-mono`).
- Do use strict semantic difficulty colors (Emerald, Amber, Rose) on quiz cards and filters.
- Do pair card elevation with a 1px border (`border-border`) so contrast is preserved across dark and light modes.
- Do keep button and control corner radii consistent at 8px (`rounded-md`) and cards at 12px (`rounded-xl`).
- (+1 more)
Components (8): Buttons, Quiz Cards, Navigation & Header, Primary Button, Secondary Button, Difficulty Badge (Easy), Difficulty Badge (Hard), Quiz Card
Full: .impeccable/design-full.md (read a section when you need its detail)
