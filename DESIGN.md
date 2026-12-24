---
name: QuizHub
description: Neo-Brutalist / Playful Editorial Learning & Quiz Platform
colors:
  ink: "#141024"
  paper: "#fffdf7"
  surface: "#ffffff"
  electric-cyan: "#08c8f0"
  cyan-mist: "#dff8ff"
  signal-yellow: "#ffd426"
  yellow-soft: "#fff4bf"
  cobalt-blue: "#2563eb"
  cobalt-hover: "#1d4ed8"
  coral-beak: "#ff6b4a"
  muted-ink: "#4f4668"
  difficulty-easy: "emerald"
  difficulty-medium: "amber"
  difficulty-hard: "rose"
typography:
  display:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 800
    lineHeight: 1.05
    fontVariationSettings: '"wdth" 85'
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1.15
    fontVariationSettings: '"wdth" 85'
  title:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  mono:
    fontFamily: "DM Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
borders:
  standard: "2px solid var(--ink-border)"
  emphasis: "3px solid var(--ink-border)"
shadows:
  xs: "2px 2px 0px 0px var(--ink-shadow)"
  sm: "3px 3px 0px 0px var(--ink-shadow)"
  md: "4px 4px 0px 0px var(--ink-shadow)"
  lg: "6px 6px 0px 0px var(--ink-shadow)"
rounded:
  sm: "8px"
  md: "10px"
  lg: "14px"
  xl: "18px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
---

# Design System: QuizHub (Neo-Brutalist / Playful Editorial)

References: `https://pressly.github.io/goose/` & `https://labaws.site/`

## Visual Identity
- **Thick Dark Borders & Hard Offset Shadows**: Interactive controls, cards, modals, badges, and navigation chrome use crisp `2px`–`3px` dark ink borders (`--ink-border: #141024`) paired with zero-blur hard offset shadows (`--shadow-brutal-xs/sm/md/lg`) and tactile press-down interaction states.
- **Tri-Accent Editorial Palette**: Electric cyan (`#08c8f0`) anchors the persistent navigation sidebar and highlight strips; signal yellow (`#ffd426`) brings playful energy to active tabs, spotlights, and badges; cobalt blue (`#2563eb`) powers primary CTAs and links — all sitting on warm studio paper (`#fffdf7`) and crisp white cards (`#ffffff`).
- **Expressive Typography**: Condensed, bold `Bricolage Grotesque` (`font-extrabold`, `"wdth" 85`, `-0.03em` tracking) for display headlines and section titles, paired with `DM Mono` (`tabular-nums`) for timers, scores, XP, ranks, and keyboard shortcuts.
- **Subtle Graph-Paper Grid**: `.bg-editorial-grid` adds a crisp, low-contrast graph-paper grid to hero frames, canvas accents, and auth panels without competing with body copy.
- **Mobile-First Ergonomics**: Touch-friendly controls (`>= 44px` tap targets on mobile), a dedicated fixed mobile bottom navigation bar (`MobileBottomNav`), mobile header search trigger, safe-area inset handling, and zero horizontal overflow.
- **No Generic AI Chrome**: Zero glassmorphism, zero blurry drop-shadows, zero decorative gradient blobs, and zero all-caps eyebrow clutter.
- **Semantic Invariants**: Difficulty badges remain Emerald (Easy), Amber (Medium), and Rose (Hard), framed with crisp 2px borders.
