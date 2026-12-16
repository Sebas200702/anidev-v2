/**
 * Label of an inclusive year range.
 *
 * @module domains/search/utils/search-url/year-range
 */

/**
 * `2013–2019`, `2020–Now` (open end) or `…–2012` (open start), with an en
 * dash; `undefined` when neither bound is set.
 */
export const getYearRangeLabel = (
  yearFrom: number | undefined,
  yearTo: number | undefined
): string | undefined =>
  yearFrom === undefined && yearTo === undefined
    ? undefined
    : `${yearFrom ?? '…'}–${yearTo ?? 'Now'}`
