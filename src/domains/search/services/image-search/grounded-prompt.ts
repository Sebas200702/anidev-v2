/**
 * Prompt of the catalog-grounded disambiguation (S24): the query image plus,
 * for each candidate entry, a labelled catalog image and a metadata line, so
 * the model compares against our data instead of its memory.
 *
 * @module domains/search/services/image-search/grounded-prompt
 */

import type { GroundedEntry } from './grounded-types'

/** Most entries sent in one call. */
export const GROUNDED_MAX_ENTRIES = 8

export const GROUNDED_SYSTEM_PROMPT =
  'You compare a query image against catalog entries of one anime franchise. ' +
  'Each entry has a label (Entry A, Entry B, ...), a metadata line and a ' +
  'catalog image of the same label (Image A, Image B, ...). Decide which ' +
  'entry the query image belongs to using art style and rendering, character ' +
  'designs, forms, costumes and the metadata. The query image can be fan art ' +
  'or a crop. Later seasons and sequels often change the art style and ' +
  'introduce new designs or forms that earlier entries never show, so do not ' +
  'default to the first or most popular entry: pick the entry whose image ' +
  'matches the query in style and designs, using the aired date as a ' +
  'tie-breaker (a newer rendering points to a newer entry). If no entry fits, ' +
  'or you cannot tell, answer none. ' +
  'Use confidence 0.85 or more only when the query and the entry image share ' +
  'designs, forms and style; use 0.5 or less when you only recognise the ' +
  'franchise. Respond ONLY with JSON: {"mal_id":number|null,' +
  '"confidence":number,"reason":string}. mal_id is the id written in the ' +
  'chosen entry line, or null for none. confidence is between 0 and 1.'

const part = (v: string | number | null | undefined, fallback = '?') =>
  v === null || v === undefined || v === '' ? fallback : String(v)

/** Metadata line of one entry. */
export function entryMetadataLine(entry: GroundedEntry): string {
  const { row } = entry
  const when = [row.year, row.season].filter(Boolean).join(' ')
  return [
    `Entry ${entry.label}: mal_id ${row.malId}`,
    `title "${part(row.title)}"`,
    `english "${part(row.titleEnglish, '-')}"`,
    `type ${part(row.type)}`,
    `aired ${part(when)}`,
    `episodes ${part(row.episodes)}`,
    `main characters ${entry.characters.join(', ') || '-'}`,
  ].join(' | ')
}

const dataUrl = (image: { mimeType: string; base64: string }) =>
  `data:${image.mimeType};base64,${image.base64}`

/** Chat messages of one grounded call. */
export function buildGroundedMessages(
  query: { mimeType: string; base64: string },
  entries: GroundedEntry[]
): unknown[] {
  const content: unknown[] = [
    { type: 'text', text: 'Query image:' },
    { type: 'image_url', image_url: { url: dataUrl(query), detail: 'low' } },
  ]
  for (const entry of entries) {
    content.push({ type: 'text', text: entryMetadataLine(entry) })
    content.push(
      entry.image
        ? { type: 'text', text: `Image ${entry.label}:` }
        : { type: 'text', text: `Image ${entry.label}: not available` }
    )
    if (entry.image) {
      content.push({
        type: 'image_url',
        image_url: { url: dataUrl(entry.image), detail: 'low' },
      })
    }
  }
  content.push({
    type: 'text',
    text: 'Which entry does the query image belong to? Answer in JSON.',
  })
  return [
    { role: 'system', content: GROUNDED_SYSTEM_PROMPT },
    { role: 'user', content },
  ]
}
