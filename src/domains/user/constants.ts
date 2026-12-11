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

/** Maximum ids per favorite list (genres, studios, anime). */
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

/** Google profile pictures (`profile.avatar` from Google sign-in). */
export const GOOGLE_AVATAR_URL_PREFIX = 'https://lh3.googleusercontent.com/'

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

/** Playlists one user can own. */
export const MAX_PLAYLISTS_PER_USER = 200

/** Tracks one playlist can hold. */
export const MAX_TRACKS_PER_PLAYLIST = 1000

/** Accepted playlist name length (characters, after trimming). */
export const PLAYLIST_NAME_MIN_LENGTH = 1
export const PLAYLIST_NAME_MAX_LENGTH = 100

/** Who owns a playlist: a user, or AniDev itself (generated). */
export const PLAYLIST_OWNER_KINDS = ['user', 'system'] as const

/** Playlist visibilities: `private` (owner only), `unlisted` (anyone with the id) or `published` (also searchable). */
export const PLAYLIST_VISIBILITIES = [
  'private',
  'unlisted',
  'published',
] as const

/** Longest accepted playlist description. */
export const PLAYLIST_DESCRIPTION_MAX_LENGTH = 500

/** Published playlists a search page returns by default. */
export const PUBLISHED_PAGE_SIZE = 20

/** Published playlists one search page returns at most. */
export const MAX_PUBLISHED_PAGE_SIZE = 50
