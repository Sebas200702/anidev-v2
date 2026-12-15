/**
 * Maps provider payloads into the response metadata fields.
 *
 * @module domains/search/services/image-search/result-meta
 */

import type {
  ImageSearchResult,
  ImageSearchTraceMoeMeta,
} from '@search/schemas/image-search-schema'
import type { TraceMoeHit } from './trace-moe'
import type { VisionLlmSearchResult } from './vision-llm'

function parseEpisodeNumber(episode: number | string | null): number | null {
  if (typeof episode === 'number') {
    return Number.isFinite(episode) ? episode : null
  }
  if (typeof episode === 'string' && episode.trim().length > 0) {
    const parsed = Number(episode)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

export function toTraceMoeMeta(
  hit: TraceMoeHit | null
): ImageSearchTraceMoeMeta | null {
  if (!hit) return null
  return {
    anilistId: hit.anilistId,
    episode: parseEpisodeNumber(hit.episode),
    from: hit.from,
    to: hit.to,
    similarity: hit.similarity,
    filename: hit.filename,
    videoUrl: hit.videoUrl || null,
    imageUrl: hit.imageUrl || null,
  }
}

export function toLlmHint(
  llm: VisionLlmSearchResult | null
): ImageSearchResult['llmHint'] {
  const top = llm?.candidates[0] ?? null
  if (!top) return null
  return {
    animeTitle: top.animeTitle ?? null,
    nativeTitle: top.nativeTitle ?? null,
    characterName: top.characterName ?? null,
  }
}
