/**
 * Stored rows into what the review page lists. Pure.
 *
 * @module domains/news/utils/review-view/util
 */
import { newsFactsSchema } from '@news/schemas'
import type { NewsBlock } from '@news/types'
import { HIDDEN, readable } from './readable'

export interface EditableBlock {
  type: 'paragraph' | 'heading' | 'list'
  text: string
  /** Index in the stored body. */
  from: number
}

export const editableBlocks = (body: NewsBlock[]): EditableBlock[] =>
  body.flatMap((block, from): EditableBlock[] => {
    if (block.type === 'list') {
      return [{ type: block.type, text: block.items.join('\n'), from }]
    }
    if (block.type !== 'paragraph' && block.type !== 'heading') return []
    return [{ type: block.type, text: block.text, from }]
  })

export interface FactRow {
  name: string
  value: string
  /** `url` is `null` for a link that is not http(s). */
  sources: { name: string; url: string | null }[]
}

export const webUrl = (url: string): string | null =>
  /^https?:$/.test(URL.parse(url)?.protocol ?? '') ? url : null

/** Equal facts share a row. A source's language is not a fact of the story. */
export const factRows = (
  signals: { sourceName: string; url: string; facts: unknown }[]
): FactRow[] => {
  const rows = new Map<string, FactRow>()
  for (const { sourceName, url, facts } of signals) {
    const parsed = newsFactsSchema.safeParse(facts)
    if (!parsed.success) continue
    for (const [name, raw] of Object.entries(parsed.data)) {
      const value = [raw]
        .flat()
        .filter((v) => v !== null && v !== '')
        .join(', ')
      if (!value || HIDDEN.has(name)) continue
      for (const [label, text] of readable(name, raw, value)) {
        const key = JSON.stringify([label, text])
        const row = rows.get(key) ?? { name: label, value: text, sources: [] }
        row.sources.push({ name: sourceName, url: webUrl(url) })
        rows.set(key, row)
      }
    }
  }
  return [...rows.values()]
}

export const ageLabel = (since: string, now = Date.now()): string => {
  const at = Date.parse(since)
  if (Number.isNaN(at)) return ''
  const hours = Math.max(0, Math.floor((now - at) / 3_600_000))
  if (hours < 1) return 'under 1 h'
  return hours < 48 ? `${hours} h` : `${Math.floor(hours / 24)} days`
}
