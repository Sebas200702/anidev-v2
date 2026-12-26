/**
 * Shapes of the music landing payload.
 *
 * @module domains/music/services/music-landing/helpers
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import type { AnimeThemeRow } from '@music/repositories/music-landing'
import type { AnimeThemeSet, MusicCard } from '@music/types'

/** The theme rows of several anime, grouped in the order they arrive. */
export const toThemeSets = (
  rows: readonly AnimeThemeRow[],
  cards: ReadonlyMap<number, MusicCard>
): AnimeThemeSet[] => {
  const sets = new Map<number, AnimeThemeSet>()
  for (const { animeId, title, total, id, type, number } of rows) {
    const song = cards.get(id)
    if (!song) continue
    const set = sets.get(animeId) ?? {
      malId: animeId,
      title,
      total,
      imageUrl: buildMediaUrl({
        entity: 'anime',
        type: 'poster',
        size: 'large',
        entity_id: animeId,
        source: 'myanimelist',
      }),
      themes: [],
    }
    set.themes.push({ label: `${type} ${number}`, song })
    sets.set(animeId, set)
  }
  return [...sets.values()]
}
