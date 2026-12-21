/**
 * Constants of the paged manga engine.
 *
 * @module domains/player/engines/manga/constants
 */
import type { EngineCapabilities, TransitionPolicy } from '@player/types'

/** Pages kept loaded ahead of the current one. */
export const PRELOAD_AHEAD = 3

/** Pages kept loaded behind the current one. */
export const PRELOAD_BEHIND = 1

/** A page is "wide" (a spread on its own) from this width/height ratio. */
export const WIDE_PAGE_RATIO = 1.2

/** Manga types read top to bottom by default. */
export const VERTICAL_MANGA_TYPES = ['manhwa', 'manhua', 'webtoon'] as const

/** Manga types read left to right by default. */
export const LTR_MANGA_TYPES = ['comic', 'comics'] as const

/** `localStorage` key prefix for per-chapter progress. */
export const PROGRESS_STORAGE_PREFIX = 'anidev:manga:progress'

/**
 * `localStorage` key prefix of the details saved beside each chapter's page
 * (`<prefix>:<source>:<manga>:<chapter>`). A separate key, so the page-index
 * value under {@link PROGRESS_STORAGE_PREFIX} keeps its old shape and the
 * resume helpers keep reading it. It starts with that prefix, so clearing
 * the reading progress clears these too.
 */
export const PROGRESS_META_PREFIX = 'anidev:manga:progress-meta'

/** Account endpoint of the reading progress (`PUT`). */
export const MANGA_PROGRESS_ENDPOINT = '/api/user/manga-progress'

/** Least time between two reading-progress sends to the account. */
export const MANGA_SYNC_INTERVAL_MS = 3000

/** Paged engine: position is a page index, nothing is temporal. */
export const MANGA_CAPABILITIES: EngineCapabilities = {
  seek: true,
  rate: false,
  quality: false,
  captions: false,
  audioTracks: false,
  pip: false,
  cast: true,
  crossfade: false,
  temporal: false,
}

/** Manga chapters never advance the queue on their own by default. */
export const MANGA_TRANSITION: TransitionPolicy = {
  crossfadeSeconds: 0,
  autoAdvance: false,
}

/** Cast format of a page image whose URL has no known extension. */
export const FALLBACK_IMAGE_FORMAT = 'image'

/** Image extensions a page URL may carry; anything else is not a format. */
export const PAGE_IMAGE_EXTENSIONS: ReadonlySet<string> = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'avif',
])
