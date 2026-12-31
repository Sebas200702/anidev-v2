/**
 * The body of a draft without the sentences that only say an earlier one
 * again. Nothing false is in them; code takes them out all the same. Pure.
 *
 * @module domains/news/utils/headline-repeats/body
 */
import type { NewsBlock, NewsDraft } from '@news/types'
import { flagsLeft } from '@news/utils/prune-draft/flags'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { wordsOf } from './util'

/** Articles, and words that stand for the work without telling anything. */
const IGNORED = new Set('a an the series title work it its'.split(' '))
/** `t` is what is left of `doesn't`. */
const NEGATIONS = new Set(
  'not no never nor without except only cannot t deny denies denied false'.split(
    ' '
  )
)
/** Who says it, a plan or a doubt: without it the sentence says more. */
const HEDGES = new Set(
  'may might could would should if unless whether reportedly allegedly rumored rumoured rumor rumour according claims claimed plan plans planned expected aims intends hopes hoped possibly possible perhaps likely tentatively'.split(
    ' '
  )
)
const QUOTE_MARK = /["“”«»]/g
/** The `no` of "Sousou no Frieren" denies nothing. */
const PARTICLE = /(?<=\p{Lu}[\p{L}'’-]* )no(?= \p{Lu})/gu

const contentOf = (text: string) =>
  wordsOf(text).filter((word) => !IGNORED.has(word))

const readOf = (text: string) => ({
  run: ` ${contentOf(text).join(' ')} `,
  doubts: wordsOf(text.replace(PARTICLE, '')).filter(
    (word) => NEGATIONS.has(word) || HEDGES.has(word)
  ),
})

/**
 * One earlier sentence holds its words in the same order with nothing between,
 * so no number or name changes hands, and doubts nothing it states. In doubt
 * the sentence stays.
 */
const isSaid = (piece: string, earlier: ReturnType<typeof readOf>[]) => {
  const words = contentOf(piece)
  return (
    words.length > 0 &&
    earlier.some(
      ({ run, doubts }) =>
        run.includes(` ${words.join(' ')} `) &&
        doubts.every((word) => words.includes(word))
    )
  )
}

/** @returns Whether a quotation is still open after the text */
const isOpenAfter = (text: string, wasOpen: boolean) =>
  (text.match(QUOTE_MARK) ?? []).reduce(
    (isOpen, mark) => (mark === '"' ? !isOpen : mark === '“' || mark === '«'),
    wasOpen
  )

/** @returns The same draft when no sentence goes */
export const withoutRepeatedSentences = (draft: NewsDraft): NewsDraft => {
  const earlier: ReturnType<typeof readOf>[] = []
  const gone = new Set<string>()
  const left = (block: NewsBlock): NewsBlock | null => {
    if (block.type !== 'paragraph') return block
    let isOpen = false
    const pieces = piecesOf([block.text])
    const kept = pieces.filter((piece) => {
      const wasOpen = isOpen
      isOpen = isOpenAfter(piece, wasOpen)
      // Quoted speech is left as it was said.
      const isSpeech = wasOpen || piece.search(QUOTE_MARK) >= 0
      if (!isSpeech && isSaid(piece, earlier)) {
        gone.add(piece)
        return false
      }
      earlier.push(readOf(piece))
      return true
    })
    if (kept.length === pieces.length) return block
    return kept.length ? { ...block, text: kept.join(' ') } : null
  }
  const blocks = draft.body.flatMap((block, from) => {
    const next = left(block)
    return next ? [{ block: next, from }] : []
  })
  if (!gone.size) return draft
  // A heading whose text all went says nothing.
  const hadText = (from: number) => draft.body[from + 1]?.type === 'paragraph'
  const stays = blocks.filter(
    ({ block, from }, at) =>
      block.type !== 'heading' ||
      !hadText(from) ||
      blocks[at + 1]?.from === from + 1
  )
  // A mark on a whole sentence that is no more goes with it.
  const checkFlags = draft.checkFlags.filter(
    ({ block, text }) => block !== null || !gone.has(text)
  )
  return {
    ...draft,
    body: stays.map(({ block }) => block),
    checkFlags: flagsLeft({
      draft: { ...draft, checkFlags },
      isRetitled: false,
      isEmptied: false,
      blocks: stays,
    }),
  }
}
