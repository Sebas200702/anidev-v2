/**
 * Tuning of the per-user "For you" mixes.
 *
 * @module domains/user/services/for-you/constants
 */
import { CacheTtl } from '@lib/cache/config'

/** Tracks in one mix. */
export const FOR_YOU_TRACK_LIMIT = 30

/** A mix with fewer tracks than this is omitted. */
export const MIX_MIN_TRACKS = 5

/** Tracks of a mix shown in the list response. */
export const MIX_PREVIEW_TRACKS = 4

/** Plays older than this no longer shape the taste profile. */
export const FOR_YOU_SEED_WINDOW_DAYS = 90

/** Most distinct played tracks used as taste seeds. */
export const FOR_YOU_SEED_PLAY_LIMIT = 100

/** Most distinct tracks whose play counts are read. */
export const FOR_YOU_STATS_LIMIT = 2000

/** Most ids taken from owned playlists and from liked playlists as seeds. */
export const FOR_YOU_SEED_PLAYLIST_LIMIT = 100

/** A track played within this many days is not recommended as popular. */
export const FOR_YOU_RECENT_PLAY_DAYS = 14

/** "On repeat": plays inside this window, at least {@link ON_REPEAT_MIN_PLAYS}. */
export const ON_REPEAT_WINDOW_DAYS = 28
export const ON_REPEAT_MIN_PLAYS = 2

/** "Rediscover": played at least this often, but not for this many days. */
export const REDISCOVER_MIN_PLAYS = 3
export const REDISCOVER_QUIET_DAYS = 30

/** Taste mixes: at most this many, picked from this many ranked seeds. */
export const TASTE_MIX_LIMIT = 6
export const TASTE_SEED_CANDIDATES = 6

/** Catalog tracks fetched per taste seed before the user's own go first. */
export const TASTE_FACET_FETCH = 60

/** A taste seed sharing more than this fraction of its tracks is skipped. */
export const TASTE_MAX_OVERLAP = 0.5

/** Anime mixes: at most this many top anime. */
export const ANIME_MIX_LIMIT = 3

/** Top artists, anime and genres expanded by discovery. */
export const FOR_YOU_TOP_PER_FACET = 3

/** Candidate tracks fetched per expanded artist, anime or genre. */
export const FOR_YOU_CANDIDATES_PER_FACET = 30

/** Score added by a track matching a top artist, anime or genre. */
export const FOR_YOU_ARTIST_WEIGHT = 3
export const FOR_YOU_ANIME_WEIGHT = 2
export const FOR_YOU_GENRE_WEIGHT = 1

/** One cache entry per user holds the whole computed set of mixes. */
export const FOR_YOU_CACHE_TTL_SECONDS = CacheTtl.VeryShort
export const FOR_YOU_CACHE_PREFIX = 'for-you-mixes'

/** Default names of a saved mix (stored as plain strings). */
export const MIX_DEFAULT_NAMES = {
  'on-repeat': 'On Repeat',
  discovery: 'Discovery',
  rediscover: 'Rediscover',
  popular: 'Popular',
} as const
