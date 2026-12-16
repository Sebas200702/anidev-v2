/**
 * Maps music database rows into anime theme payloads.
 *
 * @module domains/anime/mappers/anime-music/mapper
 */
import type {
  AnimeThemeArtist,
  AnimeThemeDB,
  AnimeThemeStream,
} from '@music/types/music-db-types'
import type { AnimeMusic } from '@anime/types'
import { buildMediaUrl } from '@media/mappers/media-url'
import { config } from '@/config'
import { buildCatalogHref } from '@utils/entity-route/catalog-href'
import { MUSIC_COVER_WIDTH } from '@music/constants'

const THEME_TYPE_BY_CODE: Record<string, AnimeMusic['type']> = {
  OP: 'opening',
  ED: 'ending',
}

const toThemeArtist = ({ name, malId }: AnimeThemeArtist) => ({
  name,
  imageUrl:
    malId == null
      ? null
      : buildMediaUrl({
          entity: 'staff',
          type: 'poster',
          size: 'small',
          entity_id: malId,
        }),
})

/**
 * Maps music rows into opening and ending theme payloads.
 *
 * @param musicList - Music rows linked to an anime (already filtered OP/ED by caller)
 * @returns {@link AnimeMusic}[] with the theme `order` and site URLs
 *
 * @remarks
 * **Type mapping:** DB `OP` → `'opening'`, `ED` → `'ending'`, anything else (`UNK`) →
 * `'unknown'` (same labels as the music cards).
 *
 * **Edge cases:**
 * - Missing title → `'Unknown Title'` for display and slug base
 * - `order` uses the real theme number (`anime_music.sequence`, published by
 *   MAL) when present; only falls back to the array index for rows without it.
 *
 * - `artists`/`streams` may be absent on rows cached before they were
 *   joined → `[]`. `audioUrl` is the `/media/music/{id}/audio` preview (omitted when
 *   `hasAudio` is false: the proxy would answer 400) and
 *   `coverUrl` the song art (`/media/music/{id}/cover`, 2x an 80px square).
 *   An artist with a MAL id gets its staff portrait (`/media/staff/{id}`).
 *
 * @see {@link mapAnimeToFullDetails}
 * @see {@link animeMusicSchema}
 */
export const mapMusicListToAnimeMusic = (
  musicList: Array<
    AnimeThemeDB & {
      artists?: AnimeThemeArtist[]
      streams?: AnimeThemeStream[]
    }
  >
): AnimeMusic[] => {
  return musicList.map((m, index) => {
    const type: AnimeMusic['type'] = THEME_TYPE_BY_CODE[m.type] ?? 'unknown'
    const url = `${config.baseUrl}${buildCatalogHref('music', m.id, m.title)}`

    return {
      order: m.sequence ?? index + 1,
      title: m.title?.trim() || 'Unknown Title',
      type,
      episodes: m.episodes,
      url,
      artists: (m.artists ?? []).map(toThemeArtist),
      streams: m.streams ?? [],
      audioUrl:
        m.hasAudio === false
          ? undefined
          : buildMediaUrl({
              entity: 'music',
              type: 'audio',
              entity_id: m.id,
            }),
      coverUrl: buildMediaUrl({
        entity: 'music',
        type: 'cover',
        entity_id: m.id,
        width: MUSIC_COVER_WIDTH,
      }),
    }
  })
}
