/**
 * Loaders of the artist and song cards.
 *
 * @module domains/seo/services/og-image/loaders/music
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import { artistDetailService } from '@music/services/artist-detail'
import { musicService } from '@music/services/music'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { cleanFacts, countFact, orNotFound } from './helpers'
import type { OgSource } from './types'

const THEME_LABEL = { OP: 'Opening', ED: 'Ending', UNK: 'Song' } as const

/** Artist card data. */
export const loadArtistSource = async (id: number): Promise<OgSource> => {
  const { value: artist } = await orNotFound(() =>
    artistDetailService.getDetail(id)
  )
  return {
    title: artist.name,
    facts: cleanFacts([
      countFact(artist.themes, 'theme song'),
      countFact(artist.anime, 'anime', 'anime'),
    ]),
    posterUrl: artist.imageUrl,
    stats: {
      themes: artist.themes,
      openings: artist.openings,
      endings: artist.endings,
      anime: artist.anime,
    },
    shape: 'portrait',
  }
}

/** Song card data (cover is square). */
export const loadMusicSource = async (id: number): Promise<OgSource> => {
  const { value: song } = await orNotFound(() =>
    musicService.getMusicDetailsById(id)
  )
  const [anime] = await animeMusicRepository
    .findFirstAnimeByMusicIds([id])
    .catch(() => [])
  const artist = song.artist.map(({ name }) => name).join(', ')
  return {
    title: song.title,
    facts: cleanFacts([THEME_LABEL[song.typeCode], artist, anime?.title]),
    posterUrl: buildMediaUrl({ entity: 'music', type: 'cover', entity_id: id }),
    shape: 'square',
  }
}
