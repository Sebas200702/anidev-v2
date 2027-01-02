/**
 * Which sentences went before a draft was stored, and why, for the person who
 * reviews it.
 *
 * @module domains/news/services/composer/cut-note
 */
import type { Doubt } from '@news/utils/news-doubts'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import type { NewsDraft } from '@news/types'
import type { Cut, Ledger } from './ledger'
import { textsOf } from './texts'

const WHY: Record<string, string> = {
  date: 'gave a date the page does not',
  catalog: 'went against our catalog',
  episode: 'told of the new episode what the page tells of another',
  part: 'told of the new part what the page tells of another',
  orphan: 'only spoke of a sentence that was removed',
  dead: 'gave a dead person a present part',
  copied: 'was the headline of a source',
  grave: 'told something grave of a person',
  unsupported: 'was not found on the page',
}

/** @returns Each sentence that went from one to the other; a copy, untold */
export const cutsBetween = (
  was: NewsDraft,
  is: NewsDraft,
  reason: string
): Cut[] => {
  const left = new Set(piecesOf(textsOf(is)))
  const isCopy = (text: string) =>
    was.checkFlags.some((flag) => flag.kind === 'copied' && flag.text === text)
  return piecesOf(textsOf(was))
    .filter((text) => !left.has(text))
    .map((text) => ({ reason, ...(!isCopy(text) && { text }) }))
}

export const cutNote = (ledger?: Pick<Ledger, 'cuts'>): Doubt[] => {
  const cuts = ledger?.cuts() ?? []
  if (!cuts.length) return []
  const told = cuts.map(({ reason, text }) => {
    const what = text ? `“${text}”` : 'A sentence'
    return `${what} ${WHY[reason] ?? reason}`
  })
  return [{ code: 'cut', detail: `Removed: ${told.join('; ')}` }]
}
