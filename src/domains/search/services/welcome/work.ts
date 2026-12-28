/**
 * One popular anime as a work: its manga and its themes.
 *
 * @module domains/search/services/welcome/work
 */
import { animeMusicService } from '@anime/services/anime-music'
import { animeSourceMangaService } from '@anime/services/anime-source-manga'
import type { AnimeCard } from '@anime/types'
import { mangaDetailsService } from '@manga/services/manga-detail'
import { buildMediaUrl } from '@media/mappers/media-url'
import type { WelcomeSong, WelcomeWork } from '@search/types'
import { buildCatalogHref } from '@utils/entity-route'

/** Themes drawn beside a work. */
const SONGS = 2

const findSongs = async (malId: number): Promise<WelcomeSong[]> => {
  const { value } = await animeMusicService.getMusicPage({
    malId,
    page: 1,
    limit: 12,
  })
  return value.list
    .flatMap(({ title, url, coverUrl, artists }) =>
      coverUrl
        ? [
            {
              title,
              coverUrl,
              href: new URL(url).pathname,
              artist: artists.map(({ name }) => name).join(', '),
            },
          ]
        : []
    )
    .slice(0, SONGS)
}

/**
 * @returns The work, or `null` when the anime lacks a manga or a theme
 * @throws {InfraError} When a lookup fails
 */
export const findWork = async (
  card: AnimeCard
): Promise<WelcomeWork | null> => {
  const source = await animeSourceMangaService.findSourceManga(card.malId)
  if (!source) return null
  const songs = await findSongs(card.malId)
  if (songs.length === 0) return null
  const { value: manga } = await mangaDetailsService.getMangaDetails(
    source.malId
  )
  return {
    anime: {
      malId: card.malId,
      title: card.title,
      href: buildCatalogHref('anime', card.malId, card.title),
      year: card.year || null,
      episodes: card.episodes || null,
      posterUrl: card.imageUrl,
      bannerUrl: buildMediaUrl({
        entity: 'anime',
        entity_id: card.malId,
        type: 'banner',
      }),
    },
    manga: {
      title: source.title,
      href: buildCatalogHref('manga', source.malId, source.title),
      volumes: manga.volumes || null,
      year: manga.year || null,
      coverUrl: buildMediaUrl({
        entity: 'manga',
        type: 'cover',
        size: 'large',
        entity_id: source.malId,
      }),
    },
    songs,
  }
}
