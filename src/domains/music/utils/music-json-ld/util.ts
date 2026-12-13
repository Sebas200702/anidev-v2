/**
 * @module domains/music/utils/music-json-ld/util
 * @remarks schema.org `MusicRecording` structured data of a song page.
 */
import type { MusicPageData } from '@music/mappers/music-page/types'

type JsonLdSource = Pick<
  MusicPageData,
  | 'title'
  | 'href'
  | 'coverUrl'
  | 'album'
  | 'durationSeconds'
  | 'releaseDate'
  | 'playCount'
> & {
  artists: { name: string }[]
  anime: { title: string; href: string } | null
  seo: { description: string }
}

/** `PT1M29S` from seconds (ISO 8601 duration). */
const toIsoDuration = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return `PT${minutes ? `${minutes}M` : ''}${rest || !minutes ? `${rest}S` : ''}`
}

/**
 * Builds the JSON-LD object of a song page.
 *
 * @param baseUrl - Site origin used to make every URL absolute
 * @returns A plain object ready for `JSON.stringify`; keys without data are absent
 * @example
 * ```typescript
 * buildMusicJsonLd(page, 'https://anidev.app')['@type'] // 'MusicRecording'
 * ```
 */
export const buildMusicJsonLd = (
  page: JsonLdSource,
  baseUrl: string
): Record<string, unknown> => {
  const absolute = (path: string) => new URL(path, `${baseUrl}/`).toString()
  return {
    '@context': 'https://schema.org',
    '@type': 'MusicRecording',
    name: page.title,
    url: absolute(page.href),
    description: page.seo.description,
    image: absolute(page.coverUrl),
    ...(page.artists.length > 0
      ? {
          byArtist: page.artists.map(({ name }) => ({
            '@type': 'MusicGroup',
            name,
          })),
        }
      : {}),
    ...(page.album
      ? { inAlbum: { '@type': 'MusicAlbum', name: page.album } }
      : {}),
    ...(page.durationSeconds
      ? { duration: toIsoDuration(page.durationSeconds) }
      : {}),
    ...(page.releaseDate ? { datePublished: page.releaseDate } : {}),
    ...(page.anime
      ? {
          isPartOf: {
            '@type': 'TVSeries',
            name: page.anime.title,
            url: absolute(page.anime.href),
          },
        }
      : {}),
    ...(page.playCount > 0
      ? {
          interactionStatistic: {
            '@type': 'InteractionCounter',
            interactionType: 'https://schema.org/ListenAction',
            userInteractionCount: page.playCount,
          },
        }
      : {}),
  }
}
