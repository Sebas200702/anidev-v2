/**
 * Prompt of the catalog-grounded disambiguation (S24): the query image plus,
 * for each candidate entry, a labelled catalog image and a metadata line, so
 * the model compares against our data instead of its memory.
 *
 * @module domains/ai/agents/anime-entry-match/prompt
 */
import type { AiImage, AiImagePart } from '@lib/ai'
import type { EntryCandidate } from './types'

export const ENTRY_MATCH_INSTRUCTIONS =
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

export const ENTRY_MATCH_REQUEST = 'Query image:'

const part = (v: string | number | null | undefined, fallback = '?') =>
  v === null || v === undefined || v === '' ? fallback : String(v)

/** Metadata line of one entry. */
export function entryMetadataLine(entry: EntryCandidate): string {
  const when = [entry.year, entry.season].filter(Boolean).join(' ')
  return [
    `Entry ${entry.label}: mal_id ${entry.malId}`,
    `title "${part(entry.title)}"`,
    `english "${part(entry.titleEnglish, '-')}"`,
    `type ${part(entry.type)}`,
    `aired ${part(when)}`,
    `episodes ${part(entry.episodes)}`,
    `main characters ${entry.characters.join(', ') || '-'}`,
  ].join(' | ')
}

/** What follows the request: the query image, then every candidate. */
export function entryMatchParts(
  query: AiImage,
  candidates: readonly EntryCandidate[]
): AiImagePart[] {
  const entries = candidates.flatMap((entry): AiImagePart[] => [
    entryMetadataLine(entry),
    ...(entry.image
      ? [`Image ${entry.label}:`, entry.image]
      : [`Image ${entry.label}: not available`]),
  ])
  return [
    query,
    ...entries,
    'Which entry does the query image belong to? Answer in JSON.',
  ]
}
