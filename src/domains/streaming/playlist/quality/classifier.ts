/**
 * Quality classifier: which of the cases A to E a resolved source falls in.
 *
 * @module domains/streaming/playlist/quality/classifier
 */
import { parsePlaylist } from './helpers'
import { buildSiblingCandidates } from './siblings'
import type { ClassifyInput, QualityCase } from './types'

const resolveAgainst = (uri: string, baseUrl: string): string => {
  try {
    return new URL(uri, baseUrl).toString()
  } catch {
    return baseUrl
  }
}

/**
 * Classifies a resolved source playlist.
 *
 * @remarks Pure: no network. Case C needs only that the provider lists a
 * pattern matching the media playlist URL; whether the siblings really exist
 * is the probe's job.
 *
 * @param input - Playlist body, upstream URL, provider and peer-source flag
 * @returns `A` to `E`, see {@linkcode QualityCase}
 */
export const classifyPlaylist = ({
  text,
  baseUrl,
  provider,
  hasPeerSources,
}: ClassifyInput): QualityCase => {
  const { variants } = parsePlaylist(text)
  if (variants.length >= 2) {
    return variants.every(({ height }) => height !== undefined) ? 'A' : 'B'
  }
  const [only] = variants
  const mediaUrl = only ? resolveAgainst(only.uri, baseUrl) : baseUrl
  if (buildSiblingCandidates(mediaUrl, provider).length > 0) return 'C'
  return hasPeerSources ? 'D' : 'E'
}
