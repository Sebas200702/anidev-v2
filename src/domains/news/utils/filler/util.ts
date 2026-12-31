/**
 * A sentence that only fills: a stock phrase, and no name or number beside the
 * title of the work. Pure.
 *
 * @module domains/news/utils/filler/util
 */
import { namesIn } from '@news/utils/source-claims/knowledge'
import { without } from '@news/utils/source-claims/strip'

const STOCK = new RegExp(
  [
    String.raw`\b(?:fans (?:can|will|are|may)|look(?:ing)? forward|stay tuned|`,
    String.raw`highly[- ]anticipated|long[- ]awaited|eagerly await\w*|`,
    String.raw`promises to|(?:more|further) (?:details|information|news)|`,
    String.raw`no (?:further|other|additional) details|`,
    String.raw`accompanying information)\b`,
  ].join(''),
  'i'
)

export const isFiller = (sentence: string, titles: string[]): boolean =>
  STOCK.test(sentence) &&
  !/\d/.test(sentence) &&
  namesIn(without(sentence, titles)).length === 0
