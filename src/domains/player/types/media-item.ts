/**
 * Serializable media item model for the unified player queue.
 *
 * @module domains/player/types/media-item
 * @remarks
 * Payloads are plain DTOs and never carry signed URLs: `/api/stream/...` URLs
 * expire, so every engine resolves its own sources when it activates. A queued
 * or shared (party) item therefore never holds a stale URL.
 */

/** Kinds of media the player can queue, one engine per kind. */
export type MediaKind = 'episode' | 'music' | 'trailer' | 'manga'

/** How the coordinator moves from this item to the next one. */
export interface TransitionPolicy {
  /** Overlap with the next item, in seconds (0 = hard cut). */
  crossfadeSeconds: number
  /** Whether the queue advances by itself when this item ends. */
  autoAdvance: boolean
}

/** Where a queued item came from, used to group and label queue rows. */
export interface QueueContext {
  kind: 'playlist' | 'mix' | 'anime' | 'search'
  id: string
}

/** Anime episode reference; sources are resolved by the episode engine. */
export interface EpisodePayload {
  malId: number
  episodeId: string
  number: number
  /** Anime poster, shown first in cast metadata. */
  posterUrl?: string
}

/** Music track reference with the preferred presentation mode. */
export interface MusicPayload {
  musicId: number
  versionId?: number
  /** Theme version number (v1, v2...) that `/media/music/{id}/*?version=` takes. */
  version?: number
  /** Video resolution label (`720p`); only used in video mode. */
  resolution?: string
  mode: 'audio' | 'video'
  /** MAL id of the anime the theme belongs to; drives the karaoke backdrop. */
  animeId?: number
  /** Title of that anime, shown after the artist in the karaoke header. */
  animeTitle?: string
  /** Theme label such as `OP` or `ED 1`. */
  themeLabel?: string
}

/** YouTube trailer reference. */
export interface TrailerPayload {
  youtubeId: string
  startSeconds?: number
}

/** Manga chapter reference in a given reading language. */
export interface MangaPayload {
  sourceId: string
  mangaId: string
  chapterId: string
  language: string
  /** Manga type (`manga`, `manhwa`...); picks the reading defaults. */
  mangaType?: string
}

/** Fields shared by every queued item. */
export interface MediaItemBase {
  /** Queue-instance id (`crypto.randomUUID`), not the resource id. */
  uid: string
  /** Stable id across clients, `${kind}:${id}`. */
  resourceId: string
  title: string
  /** Anime title or artist. */
  subtitle?: string
  artworkUrl?: string
  durationSeconds?: number
  transition: TransitionPolicy
  context?: QueueContext
  /**
   * Who queued the item: `auto` for upcoming episodes/chapters the player
   * enqueued itself (dropped with their context), `user` or missing for
   * anything the user added (kept across context changes).
   */
  origin?: 'auto' | 'user'
}

/** Anime episode queue item. */
export interface EpisodeItem extends MediaItemBase {
  kind: 'episode'
  payload: EpisodePayload
}

/** Music queue item. */
export interface MusicItem extends MediaItemBase {
  kind: 'music'
  payload: MusicPayload
}

/** Trailer queue item. */
export interface TrailerItem extends MediaItemBase {
  kind: 'trailer'
  payload: TrailerPayload
}

/** Manga chapter queue item. */
export interface MangaItem extends MediaItemBase {
  kind: 'manga'
  payload: MangaPayload
}

/** Discriminated union over every queueable media kind. */
export type MediaItem = EpisodeItem | MusicItem | TrailerItem | MangaItem
