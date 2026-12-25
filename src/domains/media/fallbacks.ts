/**
 * Which artwork stands in for a media slot that has none of its own.
 *
 * @module domains/media/fallbacks
 */
import { MediaSize, MediaType } from '@media/types/media-types'

/** Artwork that can stand in for a slot: an anime or manga media type. */
export interface MediaFallback {
  mediaType: MediaType
  mediaSize: MediaSize
}

const ANIME_BACKGROUND = {
  mediaType: MediaType.BACKGROUND,
  mediaSize: MediaSize.DEFAULT,
}
const ANIME_BANNER = {
  mediaType: MediaType.BANNER,
  mediaSize: MediaSize.DEFAULT,
}
const ANIME_POSTER = { mediaType: MediaType.POSTER, mediaSize: MediaSize.LARGE }

/**
 * What to try, in order, when a slot has no artwork (or all of it is gone),
 * keyed by `entity:mediaType`. An episode borrows from its anime; every other
 * slot borrows from the same entity. Logos and clear art have no stand-in.
 */
export const MEDIA_FALLBACKS: Readonly<
  Record<string, readonly MediaFallback[]>
> = {
  'episode:thumbnail': [ANIME_BACKGROUND, ANIME_BANNER, ANIME_POSTER],
  'anime:banner': [ANIME_BACKGROUND, ANIME_POSTER],
  'anime:background': [ANIME_BANNER, ANIME_POSTER],
  'anime:poster': [ANIME_BANNER, ANIME_BACKGROUND],
  'manga:banner': [{ mediaType: MediaType.COVER, mediaSize: MediaSize.LARGE }],
  'manga:cover': [ANIME_BANNER],
}

/** How long a stand-in image stays cached before the slot is checked again. */
export const FALLBACK_TTL_SECONDS = 60 * 60

/** Cache-Control of a stand-in image: never `immutable`. */
export const FALLBACK_CACHE_CONTROL = `public, max-age=${FALLBACK_TTL_SECONDS}`
