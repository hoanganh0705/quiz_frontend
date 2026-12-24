import Image from "next/image";
import Link from "next/link";

import { cn } from "@/shared/utils/merge-class-names";

import type React from "react";

const CARD_OUTER =
  "group relative flex h-full flex-col overflow-hidden rounded-2xl border-2 border-border bg-card text-card-foreground brutal-shadow-sm brutal-press";

const COVER_BASE_BASE = "relative w-full overflow-hidden border-b-2 border-border bg-muted";

const COVER_IMG =
  "h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]";

const BODY = "flex flex-1 flex-col gap-2 p-4 sm:p-5";

const TITLE =
  "font-display line-clamp-2 text-lg font-extrabold leading-snug tracking-tight text-foreground group-hover:text-brand transition-colors";

const DESCRIPTION = "line-clamp-2 text-sm text-muted-foreground text-pretty";

const META_ROW =
  "mt-auto flex flex-wrap items-center gap-2 border-t-2 border-border/15 pt-3 text-xs font-mono font-semibold text-muted-foreground";

const BOOKMARK_SLOT =
  "absolute right-2.5 top-2.5 z-10 rounded-full border-2 border-border bg-card p-1";

export type EntityCardAspectRatio = "16/9" | "4/3" | "1/1" | "3/4";

export type EntityCardCoverSize = "sm" | "md" | "lg";

export interface EntityCardProps {
  href: string;
  title: string;
  description?: string | null;
  /**
   * Image URL for the cover. When omitted, the card renders an initials
   * fallback inside the cover area.
   */
  imageUrl?: string | null;
  /**
   * Accessible alt for the cover image. Pass an empty string for purely
   * decorative covers (the title already labels the link).
   */
  imageAlt?: string;
  /**
   * Two-character string rendered as a fallback when `imageUrl` is missing.
   * Callers compute this from their entity (e.g. id-derived initials).
   */
  initials?: string;
  aspectRatio?: EntityCardAspectRatio;
  coverSize?: EntityCardCoverSize;
  /**
   * Optional row of badges above the meta row (right side, e.g. Verified,
   * Featured, Difficulty).
   */
  meta?: React.ReactNode;
  badges?: React.ReactNode;
  /**
   * Optional bookmark slot — rendered absolute in the cover's top-right
   * corner. Intended for `BookmarkButtonSlot` callers.
   */
  bookmarkSlot?: React.ReactNode;
  /** Extra className on the outer `<a>` element. */
  className?: string;
  /** Forwarded to the `<a>` element. `href` is replaced by `href` above. */
  linkProps?: Record<string, unknown>;
  /**
   * Heading level for the title. Default `h3`. Override to `h2` when the
   * surrounding page has no `<h2>` between its `<h1>` and this card (skipping
   * levels breaks screen-reader heading navigation).
   */
  titleHeadingLevel?: 2 | 3 | 4;
  /**
   * Optional custom CSS background for the cover area when `imageUrl` is missing.
   * Typically a brand or procedural gradient.
   */
  fallbackBackground?: string;
}

const COVER_SIZE_CLASSES: Record<EntityCardCoverSize, string> = {
  sm: "text-base",
  md: "text-lg",
  lg: "text-2xl",
};

const ASPECT_RATIO_CLASSES: Record<EntityCardAspectRatio, string> = {
  "16/9": "aspect-video",
  "4/3": "aspect-[4/3]",
  "1/1": "aspect-square",
  "3/4": "aspect-[3/4]",
};

const FALLBACK_BASE =
  "flex h-full w-full items-center justify-center font-semibold uppercase text-muted-foreground";

/**
 * Shared card primitive for any clickable entity (quiz, category, …)
 * presented as a grid tile with a cover image, title, optional description,
 * and meta row. Renders an `<a>` so the entire tile is the navigation target.
 *
 * Wrappers (e.g. `QuizCard`, `CategoryCard`) own the entity-to-prop
 * translation; `EntityCard` only knows about the shape of a card.
 */
export function EntityCard({
  href,
  title,
  description,
  imageUrl,
  imageAlt = "",
  initials,
  aspectRatio = "16/9",
  coverSize = "md",
  meta,
  badges,
  bookmarkSlot,
  className,
  linkProps,
  titleHeadingLevel = 3,
  fallbackBackground,
}: EntityCardProps) {
  const TitleTag = `h${titleHeadingLevel}` as "h2" | "h3" | "h4";

  return (
    <Link href={href} className={cn(CARD_OUTER, className)} {...linkProps}>
      <div className={cn(COVER_BASE_BASE, ASPECT_RATIO_CLASSES[aspectRatio])}>
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={imageAlt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 960px) 50vw, (max-width: 1280px) 33vw, 25vw"
            loading="lazy"
            className={COVER_IMG}
          />
        ) : initials ? (
          <span
            aria-hidden="true"
            style={fallbackBackground ? { background: fallbackBackground } : undefined}
            className={cn(
              FALLBACK_BASE,
              COVER_SIZE_CLASSES[coverSize],
              "transition-transform duration-300 group-hover:scale-105",
              fallbackBackground && "text-white font-bold tracking-wider",
            )}
          >
            {initials}
          </span>
        ) : null}
        {bookmarkSlot ? (
          <div className={BOOKMARK_SLOT}>{bookmarkSlot}</div>
        ) : null}
      </div>
      <div className={BODY}>
        <TitleTag className={TITLE}>{title}</TitleTag>
        {description ? <p className={DESCRIPTION}>{description}</p> : null}
        {(badges || meta) && (
          <div className={META_ROW}>
            {badges}
            {meta ? <span className="ml-auto">{meta}</span> : null}
          </div>
        )}
      </div>
    </Link>
  );
}

export default EntityCard;
