/**
 * Constants of play tracking and play-based ranking.
 *
 * @module domains/music/play-constants
 */

/** Where a play came from: the player or the 30 s try-before-play. */
export const MUSIC_PLAY_SOURCES = ['full', 'preview'] as const

/** A {@link MUSIC_PLAY_SOURCES} value. */
export type MusicPlaySource = (typeof MUSIC_PLAY_SOURCES)[number]

/** Same actor + same track inside this window counts once (refresh guard). */
export const PLAY_DEDUPE_WINDOW_SECONDS = 60

/** Plays one actor (user id, or IP) may record per rate-limit window. */
export const PLAY_RATE_LIMIT = 30

/** Plays older than this no longer count towards "popular". */
export const POPULAR_PLAYS_WINDOW_DAYS = 30

/**
 * Fewer distinct playable tracks than this with plays in the window means the
 * play signal is too thin to rank; popular then falls back to the MAL
 * `members` ranking of the anime a track belongs to.
 */
export const POPULAR_MIN_PLAYED_TRACKS = 20
