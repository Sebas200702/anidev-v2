/**
 * Tuning of the per-user "For you" recommendation.
 *
 * @module domains/user/services/for-you/constants
 */
import { CacheTtl } from '@lib/cache/config'

/** Tracks returned. */
export const FOR_YOU_TRACK_LIMIT = 30

/** Plays older than this no longer shape the taste profile. */
export const FOR_YOU_SEED_WINDOW_DAYS = 90

/** Most distinct played tracks used as taste seeds. */
export const FOR_YOU_SEED_PLAY_LIMIT = 100

/** Most ids taken from owned playlists and from liked playlists as seeds. */
export const FOR_YOU_SEED_PLAYLIST_LIMIT = 100

/** A track played within this many days is not recommended again. */
export const FOR_YOU_RECENT_PLAY_DAYS = 14

/** Most recent plays excluded from the recommendation. */
export const FOR_YOU_RECENT_PLAY_LIMIT = 500

/** Top artists, anime and genres of the profile that are expanded. */
export const FOR_YOU_TOP_PER_FACET = 3

/** Candidate tracks fetched per expanded artist, anime or genre. */
export const FOR_YOU_CANDIDATES_PER_FACET = 30

/** Score added by a track matching a top artist, anime or genre. */
export const FOR_YOU_ARTIST_WEIGHT = 3
export const FOR_YOU_ANIME_WEIGHT = 2
export const FOR_YOU_GENRE_WEIGHT = 1

/** Per-user cache: plays made meanwhile show up after this long. */
export const FOR_YOU_CACHE_TTL_SECONDS = CacheTtl.VeryShort
export const FOR_YOU_CACHE_PREFIX = 'for-you'
