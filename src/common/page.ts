export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

/**
 * Build a page from an already-filtered, already-sorted row set.
 * `total` is the count that matched the filters (before the slice), which is
 * what a pager needs; `items` is the slice for the requested page.
 */
export function paginate<T>(rows: T[], limit: number, offset: number): Page<T> {
  return {
    items: rows.slice(offset, offset + limit),
    total: rows.length,
    limit,
    offset,
  };
}
