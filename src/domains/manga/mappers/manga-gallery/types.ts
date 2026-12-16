/**
 * Types of the manga gallery mapper.
 *
 * @module domains/manga/mappers/manga-gallery/types
 */

import type { AnimeMediaItem } from '@anime/types'

/** One image of the gallery; `label` names its volume. */
export type MangaGalleryItem = AnimeMediaItem & { label?: string }
