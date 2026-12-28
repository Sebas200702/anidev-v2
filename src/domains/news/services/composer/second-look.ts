import type { Reading } from '@news/utils/news-doubts'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { newLedger } from './ledger'
import { openIn } from './open'
import { placesOf } from './places'
import { readAgain, type SecondReading } from './reading'
import { type Judged, type Look, readAlone } from './read-alone'
import { verdictsOf } from './verdicts'

const SKIPPED: Reading = { status: 'skipped' }

export const secondLook = async (look: Look): Promise<Judged> => {
  const { read, draft, pruned, isAutomatic } = look
  if (isAutomatic && draft.composedBy === 'model') return readAlone(look)
  const { built, sources } = read
  const flagged = pruned.faultsIn(draft)
  // A template says nothing but the facts, and nobody reads it again.
  if (!sources || draft.composedBy !== 'model') {
    const unsupported = flagged.map((quote) => ({ quote }))
    return { draft, reading: SKIPPED, unsupported }
  }
  const { catalog } = built.input
  const open = openIn(draft, built, placesOf(sources.pages, catalog), flagged)
  const ledger = sources.ledger ?? newLedger()
  const isAsked = ledger.decide('checker', { open: open.sentences.size })
  const seen: SecondReading = isAsked
    ? await readAgain(sources, catalog, draft, open.sentences.keys())
    : // Saved for the budget, it leaves them as unread as one that failed.
      { status: open.sentences.size ? 'failed' : 'skipped' }
  const { reading, unsupported, checkFlags, found } = verdictsOf(
    draft,
    open,
    seen,
    pruned.holding
  )
  const isTitleFound = piecesOf([draft.title]).every(
    (part) => found.has(part) || !open.sentences.has(part)
  )
  return { draft: { ...draft, checkFlags }, reading, unsupported, isTitleFound }
}
