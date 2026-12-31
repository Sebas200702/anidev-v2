/**
 * @module domains/news/tools/check-facts/check
 */
import { animeEntry, mangaEntry } from './entry'
import { characterEntry, staffEntry } from './person'
import type { EntryFacts, Fact, FactSubject, Verdict } from './types'
import { judgeFact } from './verdicts'

const LOADERS: Record<
  FactSubject['type'],
  (id: number) => Promise<EntryFacts>
> = {
  anime: animeEntry,
  manga: mangaEntry,
  staff: staffEntry,
  character: characterEntry,
}

/**
 * For a model or for code, on a finished text.
 *
 * @returns One verdict per fact, in order
 * @throws When the entry is hidden, missing or cannot be read
 * @example
 * ```typescript
 * await checkFacts({ type: 'staff', id: 4735 },
 *   [{ relation: 'born', value: '1946' }])
 * ```
 */
export const checkFacts = async (
  { type, id }: FactSubject,
  facts: Fact[]
): Promise<(Fact & Verdict)[]> => {
  const entry = await LOADERS[type](id)
  return facts.map((fact) => ({ ...fact, ...judgeFact(entry, fact) }))
}
