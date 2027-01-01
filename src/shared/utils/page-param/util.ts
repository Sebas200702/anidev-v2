/**
 * The `?page=` of a paged list.
 *
 * @module shared/utils/page-param/util
 */
const PAGE_PATTERN = /^[1-9]\d{0,3}$/

/**
 * @param raw - `searchParams.get('page')`
 * @returns A page between 1 and 9999; `1` for anything missing or malformed
 */
export const parsePageParam = (raw: string | null): number =>
  raw !== null && PAGE_PATTERN.test(raw) ? Number(raw) : 1
