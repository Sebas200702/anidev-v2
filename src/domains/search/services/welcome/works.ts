/**
 * Popular anime as works: the manga and the themes of each.
 *
 * @module domains/search/services/welcome/works
 * @remarks Three reads for any number of candidates; the detail services are
 * not used, they load (and cache) far more than a card draws.
 */
import { mapAnimeMusicItems } from '@anime/mappers/anime-music-item'
import type { AnimeCard } from '@anime/types'
import { buildMediaUrl } from '@media/mappers/media-url'
import { musicRelationRepository } from '@music/repositories/music-relation'
import { attachArtists } from '@music/services/anime-music/helpers'
import {
  welcomeRepository,
  type WelcomeMangaRow,
  type WelcomeThemeRow,
} from '@search/repositories/welcome'
import type { WelcomeSong, WelcomeWork } from '@search/types'
import { buildCatalogHref } from '@utils/entity-route'

/** Themes drawn beside a work. */
const SONGS = 2

const toSongs = (
  themes: WelcomeThemeRow[],
  artists: Parameters<typeof attachArtists>[1]
): WelcomeSong[] =>
  mapAnimeMusicItems(attachArtists(themes, artists))
    .slice(0, SONGS)
    .map(({ title, url, coverUrl = '', artists }) => ({
      title,
      coverUrl,
      href: new URL(url).pathname,
      artist: artists.map(({ name }) => name).join(', '),
    }))

const toWork = (
  card: AnimeCard,
  manga: WelcomeMangaRow,
  songs: WelcomeSong[]
): WelcomeWork => ({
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
    title: manga.title,
    href: buildCatalogHref('manga', manga.malId, manga.title),
    volumes: manga.volumes || null,
    year: manga.year || null,
    coverUrl: buildMediaUrl({
      entity: 'manga',
      type: 'cover',
      size: 'large',
      entity_id: manga.malId,
    }),
  },
  songs,
})

/**
 * @returns The candidates that have both a manga and a theme, in their order
 * @throws {InfraError} On database failure
 */
export const findWorks = async (cards: AnimeCard[]): Promise<WelcomeWork[]> => {
  const mangas = new Map(
    (
      await welcomeRepository.findSourceMangas(cards.map((card) => card.malId))
    ).map((row) => [row.animeId, row])
  )
  const themes = await welcomeRepository.findThemes([...mangas.keys()])
  const artists = await musicRelationRepository.findArtistsByMusicIds(
    themes.map((theme) => theme.id)
  )
  const byAnime = Map.groupBy(themes, (theme) => theme.animeId)

  return cards.flatMap((card) => {
    const manga = mangas.get(card.malId)
    const songs = toSongs(byAnime.get(card.malId) ?? [], artists)
    return manga && songs.length > 0 ? [toWork(card, manga, songs)] : []
  })
}
