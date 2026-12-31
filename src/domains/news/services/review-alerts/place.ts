/**
 * The field and sentence a doubt is about. Pure.
 *
 * @module domains/news/services/review-alerts/place
 */
import type { NewsCheckFlag } from '@news/types'
import type { Doubt } from '@news/utils/news-doubts'
import { sentencesOf } from '@news/utils/news-doubts/sentences'
import type { Field } from '@news/utils/review-doubts'

export interface Place {
  key: string
  sentence: string
}

/** The words as words: "1" is not inside "170". */
const asWords = (quote: string) => {
  const text = quote.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
  const [start, end] = [/^[\p{L}\p{N}]/u, /[\p{L}\p{N}]$/u]
  const before = start.test(quote) ? String.raw`(?<![\p{L}\p{N}])` : ''
  const after = end.test(quote) ? String.raw`(?![\p{L}\p{N}])` : ''
  return new RegExp(before + text + after, 'iu')
}

const find = ({ key, text }: Field, pattern: RegExp): Place | null => {
  const at = text.search(pattern)
  if (at === -1) return null
  let from = 0
  for (const sentence of sentencesOf(text.split('\n'))) {
    from = text.indexOf(sentence, from) + sentence.length
    if (at < from) return { key, sentence: sentence.trim() }
  }
  return null
}

const keyOf = (block: NewsCheckFlag['block']) =>
  block === 'headline' ? 'title' : String(block)

/** A flag tells its block once; the next of the same words is another flag. */
export const placer = (fields: Field[], flags: NewsCheckFlag[]) => {
  const left = [...flags]
  return ({ code, kind, quote }: Doubt): Place | null => {
    if (!quote) return null
    const at = left.findIndex(
      (flag) => code === 'flag' && flag.kind === kind && flag.text === quote
    )
    const key = at === -1 ? '' : keyOf(left.splice(at, 1)[0].block)
    const own = fields.find((field) => field.key === key)
    for (const field of own ? [own, ...fields] : fields) {
      const found = find(field, asWords(quote))
      if (found) return found
    }
    return null
  }
}
