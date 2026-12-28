/**
 * Playable source collection for an episode: host-safety filter, signed
 * playback and storyboard URLs, failure-aware ranking.
 *
 * @module domains/streaming/services/streaming/playable-sources
 */
import { env } from '@config/env'
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { getFailureCounts } from '@streaming/cache/source-health'
import { isUpstreamHostAllowed } from '@streaming/hosts'
import { resolveSourceLanguageMetadata } from '@streaming/languages'
import { resolveProviderStrategy } from '@streaming/providers'
import { episodeSourceRepository } from '@streaming/repositories/episode-source'
import { mintStoryboardUrl } from '@streaming/signing'
import type {
  EpisodePlayback,
  EpisodePlaybackSource,
} from '@streaming/types/streaming-types'
import { mintPlaybackUrl } from './playback-url'
import { mintEpisodeSubtitles } from './subtitles'
import { rankWithAlternatives } from './util'

const isPlayableSource = (row: { provider: string; src?: string }): boolean => {
  if (row.src === undefined) return true
  try {
    const resolvedUrl = resolveProviderStrategy(
      row.provider,
      row.src
    ).resolveSourceUrl(row.src)
    return isUpstreamHostAllowed(new URL(resolvedUrl).hostname)
  } catch {
    return false
  }
}

/** Signed storyboard path for a source; nothing when it has none or its host is unsafe. */
const storyboardOf = (row: {
  id: string
  thumbnailsUrl?: string
}): { thumbnailsUrl?: string } => {
  if (!row.thumbnailsUrl) return {}
  try {
    const target = new URL(row.thumbnailsUrl)
    if (target.protocol !== 'https:') return {}
    if (!isUpstreamHostAllowed(target.hostname)) return {}
    return { thumbnailsUrl: mintStoryboardUrl(row.id, row.thumbnailsUrl) }
  } catch (error) {
    if (
      error instanceof DomainError &&
      error.code === ErrorCodes.STREAM_NOT_CONFIGURED
    ) {
      throw error
    }
    return {}
  }
}

export const collectPlayableSources = async (
  episodeId: number,
  sourceRows: Awaited<
    ReturnType<typeof episodeSourceRepository.getEpisodeSourcesByEpisodeId>
  >,
  hasExternalSubtitles: boolean
): Promise<{
  sub: EpisodePlaybackSource[]
  dub: EpisodePlaybackSource[]
  primarySourceId: string | undefined
}> => {
  const sub: EpisodePlaybackSource[] = []
  const dub: EpisodePlaybackSource[] = []
  let primarySourceId: string | undefined

  for (const row of sourceRows) {
    if (row.audio !== 'sub' && row.audio !== 'dub') continue
    if (!isPlayableSource(row)) continue
    const languageMeta = resolveSourceLanguageMetadata(
      row.provider,
      row.audio,
      hasExternalSubtitles,
      row
    )
    const source: EpisodePlaybackSource = {
      id: row.id,
      provider: row.provider,
      serverName: row.serverName,
      format: row.format,
      quality: row.quality,
      priority: row.priority,
      url: await mintPlaybackUrl(row),
      ...languageMeta,
      ...storyboardOf(row),
      ...(row.skipTimes && { skipTimes: row.skipTimes }),
    }
    primarySourceId ??= row.id
    if (row.audio === 'sub') {
      sub.push(source)
    } else {
      dub.push(source)
    }
  }

  // Fail-open: counts are empty when the failure store is down.
  const failureCounts = await getFailureCounts(
    episodeId,
    [...sub, ...dub].map(({ id }) => id)
  )
  return {
    sub: rankWithAlternatives(sub, failureCounts),
    dub: rankWithAlternatives(dub, failureCounts),
    primarySourceId,
  }
}

/** Mints the signed `sub`/`dub` sources and subtitle tracks of an episode. */
export const loadEpisodePlayback = async (
  episodeId: number
): Promise<EpisodePlayback> => {
  const empty: EpisodePlayback = { sub: [], dub: [], subtitles: [] }
  if (!env.STREAM_SIGNING_SECRET) return empty

  const [sourceRows, subtitleRows] = await Promise.all([
    episodeSourceRepository.getEpisodeSourcesByEpisodeId(episodeId),
    episodeSourceRepository.getEpisodeSubtitlesByEpisodeId(episodeId),
  ])

  try {
    const { sub, dub, primarySourceId } = await collectPlayableSources(
      episodeId,
      sourceRows,
      subtitleRows.length > 0
    )
    const subtitles = mintEpisodeSubtitles(
      [...sub, ...dub],
      primarySourceId,
      subtitleRows
    )
    return { sub, dub, subtitles }
  } catch (error) {
    if (
      error instanceof DomainError &&
      error.code === ErrorCodes.STREAM_NOT_CONFIGURED
    ) {
      return empty
    }
    throw error
  }
}
