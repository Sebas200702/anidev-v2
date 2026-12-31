/**
 * A draft without its doubtful sentences, or why a person has to see it whole.
 * Code only: no model rewrites anything.
 *
 * @module domains/news/utils/prune-draft/util
 */
import { newsBodySchema } from '@news/schemas'
import type { NewsDraft } from '@news/types'
import { holds } from '@news/utils/source-claims/words'
import { type PrunedBody, pruneBody } from './body'
import { flagsLeft, pointsAt } from './flags'
import { isWrong, piecesOf } from './pieces'
import type { HeldReason, Pruned, PruneOptions } from './types'

const tells = (text: string, terms: string[]) =>
  terms.some((term) => holds(text, term))

/**
 * A value or a season tells the claim apart. With the title of the work alone,
 * the first sentence naming it does.
 */
const losesMain = (
  { fallen, kept, all }: PrunedBody,
  standfirst: string,
  { terms, names }: PruneOptions
) => {
  const own = terms.filter((term) => !names.includes(term))
  const lead = all.find((text) => tells(text, terms))
  const isLost = own.length
    ? fallen.some((text) => tells(text, own))
    : !!lead && fallen.includes(lead)
  return isLost || ![standfirst, ...kept].some((text) => tells(text, terms))
}

/** Whether what is left no longer tells the claim something cut told. */
export const cutsMain = (
  { fallen, kept, all }: Pick<PrunedBody, 'fallen' | 'kept' | 'all'>,
  standfirst: string,
  { terms, names }: Pick<PruneOptions, 'terms' | 'names'>
): boolean => {
  const own = terms.filter((term) => !names.includes(term))
  const wanted = own.length ? own : terms
  const lead = all.find((text) => tells(text, wanted))
  if (!lead || !fallen.some((text) => tells(text, wanted))) return false
  // A title alone tells no claim: only the first sentence naming it does.
  const left = own.length || !fallen.includes(lead) ? kept : []
  return ![standfirst, ...left].some((text) => tells(text, wanted))
}

const bodyProblem = (
  body: PrunedBody,
  standfirst: string,
  options: PruneOptions,
  isRetitled: boolean
): HeldReason | null => {
  const { fallen, kept, all } = body
  if (!fallen.length && !isRetitled) return null
  if (losesMain(body, standfirst, options)) return 'main'
  if (!fallen.length) return null
  const words = kept.join(' ').split(/\s+/).length
  if (kept.length < 2 || words < (options.minWords ?? 0)) return 'too-short'
  return fallen.length * 3 > all.length ? 'too-much' : null
}

/** @param sentences - Those found wrong, besides what the flags point at */
export const pruneDraft = (
  draft: NewsDraft,
  sentences: string[],
  options: PruneOptions
): Pruned => {
  const { title, standfirst, checkFlags: flags } = draft
  const wrong = new Set(sentences)
  const isBad = (block: 'headline' | 'standfirst', text: string) =>
    piecesOf([text]).some((piece) => isWrong(piece, wrong)) ||
    flags.some((flag) => pointsAt(flag, block, text))
  const isRetitled = isBad('headline', title)
  const { headline } = options
  if (isRetitled && (!headline || headline === title)) {
    return { held: 'headline' }
  }
  const isEmptied = isBad('standfirst', standfirst)
  const summary = isEmptied ? '' : standfirst
  const body = pruneBody(
    draft.body,
    wrong,
    flags,
    options.known ?? options.names.filter((name) => name !== null)
  )
  const held = bodyProblem(body, summary, options, isRetitled)
  if (held) return { held }
  return {
    draft: {
      ...draft,
      title: isRetitled ? (headline as string) : title,
      standfirst: summary,
      body: newsBodySchema.parse(body.blocks.map(({ block }) => block)),
      checkFlags: flagsLeft({
        draft,
        isRetitled,
        isEmptied,
        blocks: body.blocks,
      }),
    },
  }
}
