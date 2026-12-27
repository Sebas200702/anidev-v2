/**
 * Upstream source detection from a media asset URL host.
 *
 * @module domains/media/mappers/media-assets/detect-source
 */
import type { MediaSource } from './types'

/**
 * Infers the upstream source host for a media asset URL.
 *
 * @param src - Absolute media URL
 * @returns Detected media source identifier, or `custom` when unknown or invalid
 * @throws Does not throw; returns `custom` on URL parse failures
 * @see `mapFilteredMediaAssets` for source-based filtering
 * @example
 * ```typescript
 * detectMediaSource('https://cdn.myanimelist.net/images/anime/1.jpg')
 * // "myanimelist"
 * ```
 */
export const detectMediaSource = (src: string): MediaSource => {
  try {
    const host = new URL(src).hostname.toLowerCase()

    if (host.includes('myanimelist')) {
      return 'myanimelist'
    }

    if (host.includes('anilist')) {
      return 'anilist'
    }

    if (host.includes('kitsu')) {
      return 'kitsu'
    }

    if (host.includes('thetvdb')) {
      return 'thetvdb'
    }

    if (host.includes('tmdb') || host.includes('themoviedb')) {
      return 'tmdb'
    }

    // The only X host pictures are served from.
    if (host === 'pbs.twimg.com') {
      return 'x'
    }

    if (host.includes('youtube')) {
      return 'youtube'
    }
  } catch {
    return 'custom'
  }

  return 'custom'
}
