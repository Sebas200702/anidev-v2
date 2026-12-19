/**
 * Quality normalization of a resolved source playlist (HLS cases A to E).
 *
 * @module domains/streaming/services/variant-probe/service
 * @remarks
 * Runs on the manifest request, before the rewriter signs every URI, so
 * synthesized variant URLs are plain upstream URLs. Silent by design: any
 * failure returns the original playlist and the player never sees an error.
 * It never waits for the network: a probe runs in the background and its
 * cached result is used from the next request on.
 */
import { logger } from '@utils/logger-util'
import { getProbeResult } from '@streaming/cache/variant-probe'
import {
  annotateResolutions,
  classifyPlaylist,
  parsePlaylist,
  planSiblings,
  SIBLING_STRIPPED_ATTRIBUTES,
  SYNTH_ATTRIBUTES,
  scaleBandwidth,
  stripAttributes,
  synthesizeMaster,
} from '@streaming/playlist/quality'
import type { NormalizeQualityInput } from './types'
import { warmProbeCache } from './warm'

const synthesizeFromSingle = async (
  input: NormalizeQualityInput
): Promise<string> => {
  const { text, baseUrl, provider, sourceId, headFetch } = input
  const [only] = parsePlaylist(text).variants
  const mediaUrl = only ? new URL(only.uri, baseUrl).toString() : baseUrl
  const plan = planSiblings(mediaUrl, provider)
  if (!plan) return text

  const heights = await getProbeResult(sourceId, mediaUrl)
  if (heights === undefined) {
    void warmProbeCache(sourceId, mediaUrl, plan.candidates, headFetch)
    return text
  }
  const siblings = plan.candidates.filter(({ height }) =>
    heights.includes(height)
  )
  if (siblings.length === 0) return text

  const declared = only?.bandwidth
  const attributes = only?.attributes ?? ''
  const master = synthesizeMaster([
    {
      url: mediaUrl,
      height: plan.height,
      bandwidth: declared,
      extraAttributes: stripAttributes(attributes, SYNTH_ATTRIBUTES),
    },
    ...siblings.map(({ url, height }) => ({
      url,
      height,
      bandwidth:
        declared === undefined
          ? undefined
          : scaleBandwidth(declared, plan.height, height),
      extraAttributes: stripAttributes(attributes, SIBLING_STRIPPED_ATTRIBUTES),
    })),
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
 * @remarks `B` fills missing RESOLUTION, `C` synthesizes a master from the
 * cached probe of the predicted siblings (a miss serves the playlist as is and
 * warms the cache in the background); `A`, `D` and `E` pass through (`D` is
 * exposed by the source list, never merged here).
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
    if (qualityCase === 'B') return annotateResolutions(text)
    if (qualityCase === 'C') return await synthesizeFromSingle(input)
    return text
  } catch (error) {
    logger.warn({ err: error }, 'Quality normalization degraded (fail-open)')
    return text
  }
}
