/**
 * Rebuilds the word timing of a line from its displayed text.
 *
 * @module domains/player/utils/lyric-timing/rebuild-words
 * @remarks
 * Speech recognition substitutes, splits and merges words, so its words are
 * not trusted as the words to show. The displayed tokens are spread over the
 * line by syllable weight; only the tokens a recognised word (or a run of
 * character-level words) fuzzy-matches are pinned to its times (anchors) and
 * the rest interpolate between anchors.
 */
import { ANCHOR_MAX_SKIP, ANCHOR_MIN_SIMILARITY } from './constants'
import { splitWord } from './syllable-split'
import type { LyricWord } from './types'
import { normalizeWords } from './words'

/** Result of {@link rebuildWords}. */
export interface RebuiltWords {
  words: LyricWord[]
  /** Tokens pinned to a recognised word. */
  anchored: number
}

const normalize = (text: string): string =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

const distance = (a: string, b: string): number => {
  const row = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const above = row[j]
      row[j] = Math.min(
        row[j] + 1,
        row[j - 1] + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1)
      )
      diagonal = above
    }
  }
  return row[b.length]
}

/** 1 for equal text, down to 0; short tokens must match exactly. */
export const getSimilarity = (a: string, b: string): number => {
  if (a === b) return 1
  const longest = Math.max(a.length, b.length)
  if (Math.min(a.length, b.length) <= 3 || longest === 0) return 0
  return 1 - distance(a, b) / longest
}

/** Tokens split on spaces; lone punctuation sticks to the previous one. */
const tokenize = (text: string): string[] =>
  text
    .split(/\s+/)
    .filter(Boolean)
    .reduce<string[]>((tokens, token) => {
      if (normalize(token) === '' && tokens.length > 0)
        tokens[tokens.length - 1] += ` ${token}`
      else tokens.push(token)
      return tokens
    }, [])

const getWeight = (token: string): number =>
  Math.max(
    1,
    splitWord(token).pieces.reduce((sum, piece) => sum + piece.weight, 0)
  )

/** Span of the recognised words matching `target`, searched from `from`. */
const findMatch = (target: string, asr: LyricWord[], from: number) => {
  for (let skip = 0; skip <= ANCHOR_MAX_SKIP; skip++) {
    const first = from + skip
    let joined = ''
    for (let last = first; last < asr.length; last++) {
      joined += normalize(asr[last].text)
      if (joined.length > target.length + 2) break
      if (getSimilarity(joined, target) >= ANCHOR_MIN_SIMILARITY)
        return { first, last }
    }
  }
  return undefined
}

/**
 * @param text - Displayed (original) text of the line
 * @param asr - Recognised words of the line, in sung order
 * @param startMs - Start of the line window
 * @param endMs - End of the line window
 */
export const rebuildWords = (
  text: string,
  asr: LyricWord[],
  startMs: number,
  endMs: number
): RebuiltWords => {
  const tokens = tokenize(text)
  const spans = new Array<{ from: number; to: number } | undefined>(
    tokens.length
  )
  let cursor = 0
  tokens.forEach((token, index) => {
    const match = findMatch(normalize(token), asr, cursor)
    if (!match) return
    spans[index] = { from: asr[match.first].startMs, to: asr[match.last].endMs }
    cursor = match.last + 1
  })
  const times = new Array<[number, number]>(tokens.length)
  let index = 0
  let floor = startMs
  while (index < tokens.length) {
    const anchor = spans[index]
    if (anchor) {
      const from = Math.max(anchor.from, floor)
      times[index] = [from, Math.max(from, anchor.to)]
      floor = times[index][1]
      index++
      continue
    }
    let next = index
    while (next < tokens.length && !spans[next]) next++
    const following = spans[next]
    const ceiling = following ? Math.max(following.from, floor) : endMs
    const weights = tokens.slice(index, next).map(getWeight)
    const total = weights.reduce((sum, weight) => sum + weight, 0)
    let used = 0
    weights.forEach((weight, offset) => {
      const from = floor + ((ceiling - floor) * used) / total
      used += weight
      times[index + offset] = [from, floor + ((ceiling - floor) * used) / total]
    })
    floor = ceiling
    index = next
  }
  const words = normalizeWords(
    tokens.map((token, position) => ({
      text: token,
      startMs: Math.round(times[position][0]),
      endMs: Math.round(times[position][1]),
    })),
    startMs,
    endMs
  )
  return { words, anchored: spans.filter(Boolean).length }
}
