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
import { normalizeString } from '@utils/string/normalize-string-util'

/** Cover width in px: the 80px playlist square at 2x density. */
const COVER_WIDTH = 160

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
 * **Type mapping:** DB `OP` → `'opening'`, `ED` → `'ending'`.
 *
 * **Edge cases:**
 * - Missing title → `'Unknown Title'` for display and slug base
 * - `order` uses the real theme number (`anime_music.sequence`, published by
 *   MAL) when present; only falls back to the array index for rows without it.
 *
 * - `artists`/`streams` may be absent on rows cached before they were
 *   joined → `[]`. `audioUrl` is the `/media/music/{id}/audio` preview and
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
    const type: AnimeMusic['type'] = m.type === 'ED' ? 'ending' : 'opening'
    const slug = normalizeString({
      string: m.title?.trim() || 'Unknown Title',
      separator: '-',
    })

    const url = `${config.baseUrl}/music/${m.id}/${slug}`

    return {
      order: m.sequence ?? index + 1,
      title: m.title?.trim() || 'Unknown Title',
      type,
      episodes: m.episodes,
      url,
      artists: (m.artists ?? []).map(toThemeArtist),
      streams: m.streams ?? [],
      audioUrl: buildMediaUrl({
        entity: 'music',
        type: 'audio',
        entity_id: m.id,
      }),
      coverUrl: buildMediaUrl({
        entity: 'music',
        type: 'cover',
        entity_id: m.id,
        width: COVER_WIDTH,
      }),
    }
  })
}
