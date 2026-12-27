/**
 * Loaders of the artist and song cards.
 *
 * @module domains/seo/services/og-image/loaders/music
 * @remarks The artist card reuses the artist page's hero builders; the song
 * card follows the song page's title block (`Opening · <anime>` kicker, the
 * title, the artists under it, the square cover).
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import {
  buildArtistKicker,
  buildArtistStat,
  buildArtistSubtitle,
} from '@music/components/artist-details/helpers'
import { artistDetailService } from '@music/services/artist-detail'
import { musicService } from '@music/services/music'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { cleanFacts, countFact, latin, orNotFound } from './helpers'
import type { OgSource } from './types'

const THEME_LABEL = { OP: 'Opening', ED: 'Ending', UNK: 'Song' } as const

/** Artist card data. */
export const loadArtistSource = async (id: number): Promise<OgSource> => {
  const { value: artist } = await orNotFound(() =>
    artistDetailService.getDetail(id)
  )
  return {
    title: artist.name,
    kicker: buildArtistKicker(artist, false),
    subtitle: buildArtistSubtitle({
      ...artist,
      nameNative: latin(artist.nameNative) ?? null,
      info: (artist.info ?? []).filter(({ value }) => latin(value)),
    }),
    facts: cleanFacts([
      countFact(artist.themes, 'theme song'),
      countFact(artist.anime, 'anime', 'anime'),
    ]),
    stat: buildArtistStat(artist),
    posterUrl: artist.imageUrl,
    backdropUrl: artist.backdropUrl,
    stats: {
      themes: artist.themes,
      openings: artist.openings,
      endings: artist.endings,
      anime: artist.anime,
    },
    shape: 'round',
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
    kicker: [THEME_LABEL[song.typeCode], anime?.title]
      .filter(Boolean)
      .join(' · '),
    subtitle: artist || undefined,
    facts: cleanFacts([THEME_LABEL[song.typeCode], artist, anime?.title]),
    posterUrl: buildMediaUrl({ entity: 'music', type: 'cover', entity_id: id }),
    shape: 'square',
  }
}
