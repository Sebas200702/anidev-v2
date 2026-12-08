/**
 * Bootstrap fixture for the detail page's media gallery.
 *
 * @module domains/anime/fixtures/anime-media
 * @remarks
 * Typed as {@link AnimeMediaItem}; one trailer plus a handful of image types.
 * Used by the showcase only — never by a component.
 */
import type { AnimeMediaItem } from '@anime/types'

const item = (id: number, mediaType: string): AnimeMediaItem => ({
  id,
  mediaType,
  size: 'large',
  source: 'anilist',
  url: '/placeholder.webp',
})

/** A trailer and five images across the common artwork types. */
export const animeMediaFixture: AnimeMediaItem[] = [
  item(1, 'trailer'),
  item(2, 'banner'),
  item(3, 'poster'),
  item(4, 'background'),
  item(5, 'clearlogo'),
  item(6, 'poster'),
]
