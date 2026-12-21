/**
 * Collaborators of the grounded disambiguation (S24): per-entry key visuals,
 * main characters, small thumbnails through the media pipeline (so private
 * or hotlink-protected sources work and results hit the media cache) and the
 * LLM call.
 *
 * @module domains/search/services/image-search/grounded-providers
 */

import { optimizeMediaByUrl } from '@media/services/optimize-media-url'
import { animeCharacterMatchRepository } from '@search/repositories/anime-character-match'
import {
  animeEntryVisualRepository,
  type EntryVisual,
} from '@search/repositories/anime-entry-visual'
import sharp from 'sharp'
import { chatJson } from './llm-client'
import { parseGroundedVerdict } from './grounded-parse'
import type { GroundedAnswer, Thumbnail } from './grounded-types'

/** Long edge (px) of the catalog thumbnails sent to the model. */
export const GROUNDED_THUMB_EDGE = 256

/** Injectable collaborators of the grounded step. */
export type GroundedProviders = {
  pickVisuals: (ids: number[]) => Promise<Map<number, EntryVisual>>
  mainCharacters: (
    ids: number[],
    perAnime?: number
  ) => Promise<Map<number, string[]>>
  /** Small JPEG of a catalog image; `null` when it cannot be fetched. */
  thumbnail: (src: string, signal: AbortSignal) => Promise<Thumbnail | null>
  /** The grounded call; `null` when the LLM is not configured. */
  ask: (
    messages: unknown[],
    options: { timeoutMs: number; signal: AbortSignal }
  ) => Promise<GroundedAnswer | null>
}

async function defaultThumbnail(
  src: string,
  signal: AbortSignal
): Promise<Thumbnail | null> {
  const media = await optimizeMediaByUrl(src, { width: 240, quality: 70 })
  if (media.isPlaceholder || signal.aborted) return null
  const jpeg = await sharp(media.buffer)
    .resize({
      width: GROUNDED_THUMB_EDGE,
      height: GROUNDED_THUMB_EDGE,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .jpeg({ quality: 70 })
    .toBuffer()
  return { mimeType: 'image/jpeg', base64: jpeg.toString('base64') }
}

async function defaultAsk(
  messages: unknown[],
  options: { timeoutMs: number; signal: AbortSignal }
): Promise<GroundedAnswer | null> {
  const out = await chatJson(messages, options)
  if (!out) return null
  if (!out.ok) {
    return {
      verdict: null,
      promptTokens: null,
      completionTokens: null,
      error: out.error,
    }
  }
  return {
    verdict: parseGroundedVerdict(out.content),
    promptTokens: out.promptTokens,
    completionTokens: out.completionTokens,
  }
}

/** Production {@link GroundedProviders}. */
export function defaultGroundedProviders(): GroundedProviders {
  return {
    pickVisuals: animeEntryVisualRepository.pickVisuals,
    mainCharacters: animeCharacterMatchRepository.mainCharacters,
    thumbnail: defaultThumbnail,
    ask: defaultAsk,
  }
}
