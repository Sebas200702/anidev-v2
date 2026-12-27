/**
 * @module domains/news/utils/source-claims/words
 */
import { fold } from '@news/utils/story-input/clashes'

export const wordsOf = (text: string): string[] =>
  fold(text.normalize('NFKC')).match(/[\p{L}\p{N}]+/gu) ?? []

/** Whole words in a row, whatever the case, accents and punctuation. */
export const holds = (text: string, part: string): boolean => {
  const wanted = wordsOf(part).join(' ')
  return wanted !== '' && ` ${wordsOf(text).join(' ')} `.includes(` ${wanted} `)
}
