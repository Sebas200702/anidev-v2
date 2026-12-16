/**
 * Public ids of a chapter: a stored one (`1234`) or a numbered one (`n10.5`).
 *
 * @module domains/manga/utils/manga-chapter-id/util
 * @remarks
 * The metadata catalog knows chapters before any source is stored, when there
 * is no `manga_chapter.id` yet. Those are addressed by number; the reader
 * opens them like any other and the server finds the source at that moment.
 */

/** A parsed chapter id. */
export type ParsedChapterId =
  | { kind: 'stored'; id: number }
  | { kind: 'numbered'; number: number }

const STORED = /^[1-9]\d{0,9}$/
const NUMBERED = /^n\d{1,6}(?:\.\d{1,2})?$/
const MAX_INT32 = 2_147_483_647

/** Id of a chapter known only by its number. */
export const toNumberedChapterId = (number: number): string => `n${number}`

/** Reads a chapter id from a URL; `undefined` when it is neither kind. */
export const parseChapterId = (
  value: string | undefined
): ParsedChapterId | undefined => {
  if (value === undefined) return undefined
  if (NUMBERED.test(value)) {
    return { kind: 'numbered', number: Number(value.slice(1)) }
  }
  const id = STORED.test(value) ? Number(value) : Number.NaN
  return id <= MAX_INT32 ? { kind: 'stored', id } : undefined
}
