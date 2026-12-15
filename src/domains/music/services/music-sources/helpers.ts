/**
 * @module domains/music/services/music-sources/helpers
 * @remarks Pure filters/mappers of the music sources service.
 */
import {
  MUSIC_BLOCKED_SOURCE_HOSTS,
  MUSIC_BLOCKED_SOURCE_PROVIDERS,
} from '@music/constants'
import type { MusicSource, ScraperMusicSource } from './types'

const isBlockedHost = (url: string): boolean => {
  try {
    const { hostname } = new URL(url)
    return MUSIC_BLOCKED_SOURCE_HOSTS.some(
      (host) => hostname === host || hostname.endsWith(`.${host}`)
    )
  } catch {
    return true
  }
}

const hasPlayableUrl = (source: MusicSource): boolean => {
  const urls = [source.audioUrl, source.videoUrl].filter((url): url is string =>
    Boolean(url)
  )
  return urls.length > 0 && !urls.some(isBlockedHost)
}

/** Keeps only full tracks the custom player may play (never YouTube/Spotify). */
export const keepPlayableSources = (
  sources: ScraperMusicSource[]
): MusicSource[] =>
  sources
    .filter(
      (source) =>
        source.kind !== 'clip' &&
        !(MUSIC_BLOCKED_SOURCE_PROVIDERS as readonly string[]).includes(
          source.provider
        ) &&
        hasPlayableUrl(source)
    )
    .map(({ kind: _kind, ...source }) => source)
