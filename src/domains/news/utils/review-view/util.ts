/**
 * Stored rows into what the review page lists. Pure.
 *
 * @module domains/news/utils/review-view/util
 */
import { newsFactsSchema } from '@news/schemas'
import type { NewsBlock } from '@news/types'
import { DATE_VALUE, writtenDate } from '@news/utils/story-input/dates'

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

/** Internal values an editor has no use for. */
const HIDDEN = new Set([
  'language',
  'datePrecisions',
  'malIds',
  'candidates',
  'eventAliases',
  'labelled',
])

const LABELS: Record<string, string> = {
  events: 'Event',
  eventWork: 'Work',
  eventSeason: 'Season',
  eventName: 'New title',
  announcedBy: 'Announced by',
  cast: 'Cast',
  staff: 'Staff',
  titles: 'Name quoted',
  studio: 'Studio',
  trailerUrl: 'Trailer',
  officialSite: 'Official site',
  songs: 'Theme song',
  eventRelation: 'Relation',
  eventMedium: 'Medium',
  eventPart: 'Part',
  background: 'Already known',
  unknown: 'Not clear if new',
}

/** "new-anime" is our own code: an editor reads "New anime". */
const plain = (code: string) =>
  `${code[0]?.toUpperCase() ?? ''}${code.slice(1).replace(/-/g, ' ')}`

/** A dated fact reads as a sentence: what, about which work, when. */
const readable = (
  name: string,
  raw: unknown,
  value: string
): [string, string][] => {
  if (name === 'events') {
    return [[LABELS[name], [raw].flat().map(String).map(plain).join(', ')]]
  }
  if (name === 'background' || name === 'unknown') {
    return [raw].flat().map((item) => {
      const [kind, ...rest] = String(item).split('|')
      const [[label, text]] = readable(kind, rest.join('|'), rest.join('|'))
      return [LABELS[name], `${label}: ${text}`]
    })
  }
  if (name === 'songs') {
    return [raw]
      .flat()
      .map((item) => [
        LABELS[name],
        String(item).split('|').filter(Boolean).join(', '),
      ])
  }
  if (name !== 'dated') return [[LABELS[name] ?? name, value]]
  return [raw].flat().map((item) => {
    const [role, date = '', subject] = String(item).split('|')
    const when = DATE_VALUE.test(date) ? writtenDate(date) : date
    return ['Date', `${plain(role)} of ${subject}: ${when}`]
  })
}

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
