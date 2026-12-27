/**
 * Stored rows into what the review page lists. Pure.
 *
 * @module domains/news/utils/review-view/util
 */
import { newsFactsSchema } from '@news/schemas'
import type { NewsBlock, NewsCheckFlag } from '@news/types'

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
      if (!value || name === 'language') continue
      const key = JSON.stringify([name, value])
      const row = rows.get(key) ?? { name, value, sources: [] }
      row.sources.push({ name: sourceName, url: webUrl(url) })
      rows.set(key, row)
    }
  }
  return [...rows.values()]
}

const LABELS: Record<NewsCheckFlag['kind'], string> = {
  number: 'Unsupported number',
  date: 'Check the date',
  quote: 'Unsupported quote',
  name: 'Unsupported name',
  phrase: 'Unsupported phrase',
  spelling: 'Check the spelling',
  'fact-id': 'Unknown fact cited',
  'no-fact': 'No fact behind it',
  'source-conflict': 'Sources disagree',
}

export const flagLabel = ({ kind }: NewsCheckFlag): string => LABELS[kind]

export const writerLabel = ({
  composedBy,
  modelName,
}: {
  composedBy: 'model' | 'template' | 'person'
  modelName: string | null
}): string => {
  if (composedBy === 'template') return 'Template'
  if (composedBy === 'model') return modelName ?? 'Model'
  return modelName ? `Person, from ${modelName}` : 'Person'
}

export const ageLabel = (since: string, now = Date.now()): string => {
  const at = Date.parse(since)
  if (Number.isNaN(at)) return ''
  const hours = Math.max(0, Math.floor((now - at) / 3_600_000))
  if (hours < 1) return 'under 1 h'
  return hours < 48 ? `${hours} h` : `${Math.floor(hours / 24)} days`
}
