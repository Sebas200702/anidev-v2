/**
 * Quality normalization of a resolved source playlist (HLS cases A to E).
 *
 * @module domains/streaming/services/variant-probe/service
 * @remarks
 * Runs on the manifest request, before the rewriter signs every URI, so
 * synthesized variant URLs are plain upstream URLs. Silent by design: any
 * failure returns the original playlist and the player never sees an error.
 */
import { logger } from '@utils/logger-util'
import { getProbeResult, setProbeResult } from '../../cache/variant-probe'
import {
  annotateResolutions,
  buildSiblingCandidates,
  classifyPlaylist,
  inferHeight,
  parsePlaylist,
  synthesizeMaster,
} from '../../playlist/quality'
import type { SiblingCandidate } from '../../playlist/quality/types'
import { probeSiblings } from './probe'
import type { NormalizeQualityInput } from './types'

const STRIP_ATTRIBUTES = /(?:^|,)(?:BANDWIDTH|RESOLUTION)=[^,]*/g

/** Attributes worth copying to every synthesized variant (groups, codecs). */
const extraAttributesOf = (attributes: string): string =>
  attributes.replace(STRIP_ATTRIBUTES, '').replace(/^,/, '')

const loadSiblings = async (
  { sourceId, provider, headFetch }: NormalizeQualityInput,
  mediaUrl: string
): Promise<SiblingCandidate[]> => {
  const cached = await getProbeResult(sourceId, mediaUrl)
  if (cached) return cached
  const alive = await probeSiblings(
    buildSiblingCandidates(mediaUrl, provider),
    headFetch
  )
  await setProbeResult(sourceId, mediaUrl, alive)
  return alive
}

const synthesizeFromSingle = async (
  input: NormalizeQualityInput
): Promise<string> => {
  const { text, baseUrl } = input
  const [only] = parsePlaylist(text).variants
  const mediaUrl = only ? new URL(only.uri, baseUrl).toString() : baseUrl
  const height = inferHeight(mediaUrl)
  if (height === undefined) return text
  const siblings = await loadSiblings(input, mediaUrl)
  if (siblings.length === 0) return text

  const extraAttributes = only ? extraAttributesOf(only.attributes) : ''
  const master = synthesizeMaster([
    { url: mediaUrl, height, bandwidth: only?.bandwidth, extraAttributes },
    ...siblings.map((sibling) => ({ ...sibling, extraAttributes })),
  ])
  if (!only) return master
  const kept = text
    .split(/\r?\n/)
    .filter((line, at) => line && at !== only.line && at !== only.uriLine)
  return [...kept, ...master.split('\n').slice(1)].join('\n')
}

/**
 * Normalizes the quality ladder of a resolved source playlist.
 *
 * @remarks `B` fills missing RESOLUTION, `C` probes predicted siblings (result
 * cached per source, long TTL) and synthesizes a master; `A`, `D` and `E` pass
 * through (`D` is exposed by the source list, never merged here).
 *
 * @param input - Playlist, upstream URL, provider and HEAD transport
 * @returns The playlist to rewrite and serve; the input text on any failure
 */
export const normalizePlaylistQuality = async (
  input: NormalizeQualityInput
): Promise<string> => {
  const { text, baseUrl, provider, hasPeerSources } = input
  try {
    const qualityCase = classifyPlaylist({
      text,
      baseUrl,
      provider,
      hasPeerSources,
    })
    if (qualityCase === 'B') return annotateResolutions(text, baseUrl)
    if (qualityCase === 'C') return await synthesizeFromSingle(input)
    return text
  } catch (error) {
    logger.warn({ err: error }, 'Quality normalization degraded (fail-open)')
    return text
  }
}
