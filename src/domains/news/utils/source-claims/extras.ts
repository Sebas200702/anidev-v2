/**
 * What a claim says beside its value, as far as its page says it too.
 *
 * @module domains/news/utils/source-claims/extras
 */
import type { QuotedClaim } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import { givesOrders } from '@news/utils/model-orders'
import { aboutOn, titleOf } from './about'
import { isJob, isPart } from './job-words'
import { isDate } from './kinds'
import { type Tie, tieOf } from './tied'
import { holds } from './words'

/** Who had a role is no news of who has it. */
const FORMER = /\b(?:former|formerly|outgoing|ex)\b/i

/** Whose the role is; `absent` when the sentence gives nobody one like it. */
const roleTie = (
  { kind, value }: Pick<QuotedClaim, 'kind' | 'value'>,
  role: string,
  sentence: string,
  works: string[]
): Tie => {
  if (kind !== 'cast' && kind !== 'staff') return 'absent'
  if (FORMER.test(sentence)) return 'other'
  const isRole = kind === 'staff' ? isJob : isPart
  if (!role || givesOrders(role) || !isRole(role)) return 'absent'
  return tieOf(sentence, value, role, works)
}

/**
 * The free fields the page holds: the work anywhere on it, the rest beside
 * the quote, and a role only as that very person's. `null` when the sentence
 * gives the role to another, or when the claim cannot stand without its work:
 * a date needs one, and a side claim may be about another.
 */
export const keptExtras = (
  { kind, value, extras: { about: named, ...others } }: QuotedClaim,
  { paragraphs }: SourcePage,
  sentence: string,
  isSide: boolean
): QuotedClaim['extras'] | null => {
  const about =
    named && !givesOrders(named) ? aboutOn(paragraphs.join('\n'), named) : null
  if (named && !about && (isDate(kind) || isSide)) return null
  const { role = '', ...free } = others
  const works = about ? [about, titleOf(about)] : []
  const tie = roleTie({ kind, value }, role, sentence, works)
  if (tie === 'other') return null
  const kept = Object.entries(free).filter(
    ([, text]) => !givesOrders(text) && holds(sentence, text)
  )
  return {
    ...Object.fromEntries(kept),
    ...(tie === 'tied' && { role }),
    ...(about && { about }),
  }
}
