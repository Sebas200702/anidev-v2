/**
 * Builds queue items for the vanilla "play" buttons of anime and search.
 *
 * @module domains/player/utils/music-item/util
 * @remarks
 * Those buttons only know the track's `/media/music/{id}/audio` URL plus the
 * labels printed next to it, so the id is recovered from the URL. The item
 * never stores that URL: the music engine derives it again when it loads.
 */
import type { MediaItem } from '@player/types'
import { buildCatalogHref } from '@utils/entity-route/catalog-href'

/** What a launcher button knows about a track. */
export interface MusicItemInput {
  audioUrl: string
  title: string
  /** Artist line shown by the mini-player and the queue. */
  artist?: string
  artworkUrl?: string
  /** Anime the theme belongs to (all optional; missing = no backdrop). */
  animeId?: number
  animeTitle?: string
  themeLabel?: string
}

const AUDIO_URL = /\/media\/music\/(\d+)\/audio(?:[?#]|$)/

let counter = 0

const createUid = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `music-${Date.now().toString(36)}-${(counter++).toString(36)}`

/**
 * Page that hosts the docked player of a track: the canonical
 * `/music/<id>/<slug>` URL, or `/music/<id>` when the title yields no slug.
 */
export const getMusicRoute = (musicId: number, title?: string): string =>
  buildCatalogHref('music', musicId, title)

/** Track id inside a `/media/music/{id}/audio` URL, or `undefined`. */
export const parseMusicId = (audioUrl: string): number | undefined => {
  const match = AUDIO_URL.exec(audioUrl)
  return match ? Number(match[1]) : undefined
}

/**
 * Creates an audio-mode music item, or `undefined` when `audioUrl` is not a
 * track audio URL.
 */
export const createMusicItem = (
  input: MusicItemInput
): MediaItem | undefined => {
  const musicId = parseMusicId(input.audioUrl)
  if (musicId === undefined) return undefined
  return {
    uid: createUid(),
    kind: 'music',
    resourceId: `music:${musicId}`,
    title: input.title,
    subtitle: input.artist,
    artworkUrl: input.artworkUrl,
    transition: { crossfadeSeconds: 0, autoAdvance: true },
    payload: {
      musicId,
      mode: 'audio',
      ...(input.animeId ? { animeId: input.animeId } : {}),
      ...(input.animeTitle ? { animeTitle: input.animeTitle } : {}),
      ...(input.themeLabel ? { themeLabel: input.themeLabel } : {}),
    },
  }
}
