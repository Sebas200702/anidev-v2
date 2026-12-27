/**
 * The grounded call (S24) through the entry match agent. When no available
 * model takes every image, the 4 best candidates go instead.
 *
 * @module domains/search/services/image-search/grounded-ask
 */

import { type AiImage, type EntryCandidate, matchAnimeEntry } from '@ai/agents'
import { toGroundedVerdict } from './grounded-parse'
import type { GroundedAnswer, GroundedEntry, Thumbnail } from './grounded-types'

/** Candidates sent when not every image fits a model. */
export const GROUNDED_FALLBACK_ENTRIES = 4

const image = ({ mimeType, base64 }: Thumbnail): AiImage => ({
  mediaType: mimeType,
  bytes: new Uint8Array(Buffer.from(base64, 'base64')),
})

const candidate = (entry: GroundedEntry): EntryCandidate => {
  const { row } = entry
  return {
    label: entry.label,
    malId: row.malId,
    title: row.title,
    titleEnglish: row.titleEnglish,
    type: row.type,
    year: row.year,
    season: row.season,
    episodes: row.episodes,
    characters: entry.characters,
    image: entry.image && image(entry.image),
  }
}

/** `null` when no provider is configured. */
export async function askGrounded(
  query: Thumbnail,
  entries: GroundedEntry[],
  { timeoutMs, signal }: { timeoutMs: number; signal: AbortSignal }
): Promise<GroundedAnswer | null> {
  const startedAt = Date.now()
  const ask = (offered: GroundedEntry[]) =>
    matchAnimeEntry(image(query), offered.map(candidate), {
      signal,
      budgetMs: timeoutMs - (Date.now() - startedAt),
    })
  let offered = entries
  let run = await ask(offered)
  const withImage = entries.filter((e) => e.image).length
  if (!run.ok && !signal.aborted && withImage > GROUNDED_FALLBACK_ENTRIES) {
    offered = entries.slice(0, GROUNDED_FALLBACK_ENTRIES)
    run = await ask(offered)
  }
  if (!run.ok) {
    if (run.error.reason === 'unavailable') return null
    return {
      verdict: null,
      promptTokens: null,
      completionTokens: null,
      error: `Vision LLM ${run.error.code}`,
    }
  }
  const verdict = toGroundedVerdict(run.output)
  const isOffered = offered.some((e) => e.row.malId === verdict.malId)
  return {
    verdict: isOffered ? verdict : { ...verdict, malId: null },
    promptTokens: run.usage.inputTokens ?? null,
    completionTokens: run.usage.outputTokens ?? null,
  }
}
