/**
 * How many sentences went before a draft was stored, and why: counts only, for
 * the person who reviews it.
 *
 * @module domains/news/services/composer/cut-note
 */
import type { Doubt } from '@news/utils/news-doubts'
import type { Ledger } from './ledger'

const WHY: Record<string, string> = {
  date: 'gave a date the page does not',
  catalog: 'went against our catalog',
  time: 'counted time from today',
  dead: 'gave a dead person a present part',
  speech: 'spoke in the first person',
  leans: 'made no sense without a cut one',
  filler: 'told nothing',
  unsupported: 'were not found on the page',
}

export const cutNote = (ledger?: Pick<Ledger, 'cuts'>): Doubt[] => {
  const cuts = Object.entries(ledger?.cuts() ?? {})
  const total = cuts.reduce((sum, [, count]) => sum + count, 0)
  if (!total) return []
  const reasons = cuts.map(([why, count]) => `${count} ${WHY[why] ?? why}`)
  return [{ code: 'cut', detail: `${total} cut: ${reasons.join('; ')}` }]
}
