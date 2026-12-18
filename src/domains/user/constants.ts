/**
 * Domain constants for users and profiles.
 *
 * @module domains/user/constants
 */
import type { UserListStatus } from '@user/schemas/user-list-schema'

/** Self-declared engagement level (onboarding step 3). */
export const FANATIC_LEVELS = ['low', 'medium', 'high'] as const

/** How often the user watches anime. */
export const WATCH_FREQUENCIES = ['daily', 'weekly', 'monthly'] as const

/** Preferred anime format. */
export const PREFERRED_FORMATS = [
  'tv',
  'movie',
  'ova',
  'ona',
  'special',
  'music',
] as const

/** What the user comes to AniDev for (one value per existing section). */
export const USER_INTERESTS = ['anime', 'manga', 'music'] as const

/** Maximum ids per favorite list (genres, studios, anime, manga, music). */
export const MAX_FAVORITES_PER_LIST = 50

/** Profile images an owner can set. */
export const PROFILE_IMAGE_KINDS = ['avatar', 'banner'] as const

/** Output size per profile image kind (cover-resized, WebP). */
export const PROFILE_IMAGE_SIZES = {
  avatar: { width: 512, height: 512 },
  banner: { width: 1920, height: 534 },
} as const

/** Decoded formats accepted for uploads (sharp `metadata().format`). */
export const PROFILE_IMAGE_INPUT_FORMATS = [
  'jpeg',
  'png',
  'webp',
  'gif',
  'heif',
] as const

/** HEIF compression accepted: AVIF only (HEIC stays out). */
export const PROFILE_IMAGE_HEIF_COMPRESSION = 'av1'

/** Largest accepted upload file (5 MiB). */
export const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024

/** Multipart framing allowance on top of the file in `Content-Length`. */
export const PROFILE_IMAGE_MULTIPART_OVERHEAD_BYTES = 64 * 1024

/** Decoded pixel cap guarding sharp against decompression bombs. */
export const PROFILE_IMAGE_MAX_INPUT_PIXELS = 40_000_000

/** Smallest crop side in source pixels. */
export const PROFILE_IMAGE_MIN_CROP_SIDE = 16

/** WebP quality for stored profile images. */
export const PROFILE_IMAGE_WEBP_QUALITY = 82

/** MIME type of every stored profile image. */
export const PROFILE_IMAGE_CONTENT_TYPE = 'image/webp'

/** `anime_media.media_type` of the art a profile banner can be picked from. */
export const PROFILE_BANNER_MEDIA_TYPE = 'banner'

/** Anime offered by the profile image pickers. */
export const GALLERY_GROUPS = 24

/** Popular anime read to fill {@link GALLERY_GROUPS} once sequels are out. */
export const GALLERY_ANIME_POOL = 80

/** Characters and banners offered per anime. */
export const GALLERY_CHARACTERS_PER_ANIME = 10
export const GALLERY_BANNERS_PER_ANIME = 4

/** Pictures of the sign-in providers (first `profile.avatar` of their users). */
export const PROVIDER_AVATAR_URL_PREFIXES = [
  'https://lh3.googleusercontent.com/',
  // Not the whole host: it also serves files that anyone attaches.
  'https://cdn.discordapp.com/avatars/',
  'https://cdn.discordapp.com/embed/avatars/',
  'https://static-cdn.jtvnw.net/',
  'https://avatars.githubusercontent.com/',
] as const

/** External list providers a user can import from (by public username). */
export const LIST_IMPORT_PROVIDERS = ['anilist', 'mal'] as const

/** Most recently updated entries one import accepts; older ones are dropped. */
export const MAX_IMPORT_ENTRIES = 5000

/** Per-request timeout for list provider calls, in milliseconds. */
export const LIST_IMPORT_TIMEOUT_MS = 10_000

/** AniList GraphQL endpoint (no credentials needed for public lists). */
export const ANILIST_GRAPHQL_URL = 'https://graphql.anilist.co'

/** MyAnimeList API v2 base URL; requires a client id. */
export const MAL_API_BASE_URL = 'https://api.myanimelist.net/v2'

/** Entries per MAL animelist page (the API maximum). */
export const MAL_PAGE_SIZE = 1000

/** Overall budget for one import across all provider requests, in milliseconds. */
export const LIST_IMPORT_DEADLINE_MS = 25_000

/** Rows per `INSERT` of the import upsert, well under the Postgres bind-parameter limit. */
export const IMPORT_CHUNK_SIZE = 1000

/** Provider statuses meaning "no such public list". */
export const NOT_FOUND_STATUSES = new Set([403, 404])

/** AniList media list status → AniDev list status; unknown statuses are dropped. */
export const ANILIST_STATUS_MAP: Record<string, UserListStatus> = {
  CURRENT: 'watching',
  REPEATING: 'watching',
  COMPLETED: 'completed',
  PLANNING: 'plan_to_watch',
  PAUSED: 'on_hold',
  DROPPED: 'dropped',
}

/** AniList query reading every anime list (custom lists included) of a user. */
export const ANILIST_LIST_QUERY = `query ($userName: String) {
  MediaListCollection(userName: $userName, type: ANIME) {
    lists {
      entries {
        mediaId
        status
        score(format: POINT_10_DECIMAL)
        progress
        updatedAt
        media { idMal }
      }
    }
  }
}`

export * from './constants/playlist'
