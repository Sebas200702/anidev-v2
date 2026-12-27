/**
 * The stored wins of an award, read leniently: a bad entry is left out.
 *
 * @module domains/people/utils/awards/details
 */
import { z } from 'zod'
import { normaliseFactValues } from '@people/utils/fact-values'
import type { AwardItem, AwardWin } from './types'

const winSchema = z
  .object({
    year: z.number().int().optional(),
    work: z.string().trim().min(1).optional(),
  })
  .refine((win) => win.year !== undefined || win.work !== undefined)

/** Valid wins, oldest first, undated last. */
export const parseAwardDetails = (raw: unknown): AwardWin[] => {
  if (!Array.isArray(raw)) return []
  return raw
    .flatMap((entry) => {
      const win = winSchema.safeParse(entry)
      return win.success ? [win.data] : []
    })
    .sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity))
}

const shown = (value: string): string =>
  (normaliseFactValues('award', [value.trim()])[0] ?? '').toLowerCase()

/**
 * The awards as the page names them, each with its wins.
 *
 * @param names - Award values in display form
 * @param rows - Stored rows of the award kind
 * @param hrefOf - Page of a work, when the catalog holds it
 */
export const toAwards = (
  names: string[],
  rows: { value: string; details?: unknown }[],
  hrefOf: (work: string) => string | undefined = () => undefined
): AwardItem[] => {
  const wins = new Map<string, AwardWin[]>()
  for (const { value, details } of rows) {
    const found = parseAwardDetails(details)
    if (found.length === 0) continue
    const key = shown(value)
    wins.set(key, [...(wins.get(key) ?? []), ...found])
  }
  return names.map((name) => ({
    name,
    wins: parseAwardDetails(wins.get(name.toLowerCase())).map((win) => {
      const href = win.work && hrefOf(win.work)
      return href ? { ...win, href } : win
    }),
  }))
}
