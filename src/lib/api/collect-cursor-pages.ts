export interface CursorPageEnvelope<T> {
  data?: T[];
  meta?: {
    pagination?: {
      nextCursor?: string | Record<string, unknown> | null;
      hasNextPage?: boolean;
    };
  };
}

export interface CollectAllCursorPagesOptions<T> {
  getId: (item: T) => string;
  maxPages?: number;
}

const DEFAULT_MAX_PAGES = 20;

/**
 * Fetches all pages from a cursor-paginated SDK endpoint, deduplicating by ID.
 */
export async function collectAllCursorPages<T>(
  fetchPage: (cursor: string | undefined) => Promise<CursorPageEnvelope<T>>,
  options: CollectAllCursorPagesOptions<T>,
): Promise<T[]> {
  const maxPages = options.maxPages ?? DEFAULT_MAX_PAGES;
  const seenIds = new Set<string>();
  const collected: T[] = [];
  let cursor: string | undefined;

  for (let page = 0; page < maxPages; page += 1) {
    const result = await fetchPage(cursor);
    const items = result.data ?? [];

    for (const item of items) {
      const id = options.getId(item);
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      collected.push(item);
    }

    const pagination = result.meta?.pagination;
    if (
      !pagination?.hasNextPage ||
      typeof pagination.nextCursor !== "string" ||
      pagination.nextCursor.length === 0
    ) {
      break;
    }
    cursor = pagination.nextCursor;
  }

  return collected;
}
