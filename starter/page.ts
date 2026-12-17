export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export function paginate<T>(rows: T[], limit: number, offset: number): Page<T> {
  return {
    items: rows.slice(offset, offset + limit),
    total: rows.length,
    limit,
    offset,
  };
}
