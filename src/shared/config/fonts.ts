import { Bricolage_Grotesque, DM_Mono } from "next/font/google";

/**
 * Bricolage Grotesque Variable — global editorial display & UI sans.
 * Loaded as a full variable font (`weight: "variable"`) with `opsz` and `wdth`
 * axes enabled so condensed display headings (`wdth: 85`) and body copy render
 * with the authentic variable typeface everywhere.
 */
export const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin", "vietnamese"],
  weight: "variable",
  axes: ["opsz", "wdth"],
  display: "swap",
  variable: "--font-app-sans",
});

/**
 * Editorial monospace for timers, scores, XP, ranks,
 * question indices, and keyboard shortcuts.
 */
export const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-app-mono",
});

// Preserve legacy exports as aliases in case any test or module imports them.
export const outfit = bricolageGrotesque;
export const jetbrainsMono = dmMono;
