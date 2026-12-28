/**
 * Two readers read every article a model wrote, whoever will decide on it. A
 * template says nothing but the facts, and nobody reads it.
 *
 * @module domains/news/services/composer/second-look
 */
import { type Judged, type Look, readWhole } from './read-whole'

export const secondLook = async (look: Look): Promise<Judged> => {
  const { read, draft, pruned } = look
  if (read.sources && draft.composedBy === 'model') return readWhole(look)
  const unsupported = pruned.faultsIn(draft).map((quote) => ({ quote }))
  return { draft, reading: { status: 'skipped' }, unsupported }
}
