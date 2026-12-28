/**
 * A draft without the grave sentences of another matter, and without what leans
 * on them. Every other flag stays on its text.
 *
 * @module domains/news/services/composer/lighten
 */
import type { NewsBlock, NewsDraft } from '@news/types'
import type { pruneStory } from '@news/utils/prune-draft'
import { cutsBetween } from './cut-note'
import type { Cut } from './ledger'

const textIn = (block: NewsBlock) => {
  if (block.type === 'list') return block.items.join(' ')
  return 'text' in block ? block.text : ''
}

/** @returns `null` when the article cannot do without them */
export const withoutGrave = (
  { without }: ReturnType<typeof pruneStory>,
  draft: NewsDraft,
  grave: string[]
): { draft: NewsDraft; cuts: Cut[] } | null => {
  const left = grave.length ? without(grave, []) : null
  if (!left) return null
  const cuts = cutsBetween(draft, left, 'grave')
  const all = [left.title, left.standfirst, ...left.body.map(textIn)].join('\n')
  const checkFlags = draft.checkFlags.flatMap((flag) => {
    if (!all.includes(flag.text)) return []
    if (typeof flag.block !== 'number') return [flag]
    const at = left.body.findIndex((part) => textIn(part).includes(flag.text))
    return [{ ...flag, block: at < 0 ? null : at }]
  })
  return { draft: { ...left, checkFlags }, cuts }
}
