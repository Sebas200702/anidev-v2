/**
 * The add-to-queue request a button carries in its `data-queue-*`
 * attributes.
 *
 * @module shared/components/queue-add-button/request
 * @remarks
 * Cards and heros are zero-JS: they print the request as attributes, the
 * delegated script reads it back from `dataset` and hands it to the player
 * shell. Songs, episodes and chapters are added at once; anime and manga ask
 * which episodes or chapters first.
 */

/** A track; the id is read from its `/media/music/{id}/audio` URL. */
export interface MusicQueueAdd {
  kind: 'music'
  audioUrl: string
  title: string
  artist?: string
  artworkUrl?: string
}

/** A whole anime: the shell asks which episodes. */
export interface AnimeQueueAdd {
  kind: 'anime'
  malId: number
  title: string
  artworkUrl?: string
}

/** A whole manga: the shell asks which chapters. */
export interface MangaQueueAdd {
  kind: 'manga'
  malId: number
  title: string
  artworkUrl?: string
  mangaType?: string
  /** Reading language; the API picks the largest one when missing. */
  language?: string
}

/** One episode, added at once. */
export interface EpisodeQueueAdd {
  kind: 'episode'
  malId: number
  number: number
  /** Episode title. */
  title?: string
  animeTitle: string
  artworkUrl?: string
}

/** One chapter, added at once. */
export interface ChapterQueueAdd {
  kind: 'chapter'
  malId: number
  chapterId: string
  number: number
  /** Manga title. */
  title: string
  language: string
  artworkUrl?: string
  mangaType?: string
}

/** Everything an add-to-queue button can ask for. */
export type QueueAddRequest =
  | MusicQueueAdd
  | AnimeQueueAdd
  | MangaQueueAdd
  | EpisodeQueueAdd
  | ChapterQueueAdd

/** Request field → attribute suffix (`data-queue-<suffix>`). */
const FIELDS = {
  malId: 'mal-id',
  title: 'title',
  artworkUrl: 'artwork',
  audioUrl: 'audio',
  artist: 'artist',
  animeTitle: 'anime-title',
  number: 'number',
  chapterId: 'chapter-id',
  language: 'language',
  mangaType: 'type',
} as const

type Field = keyof typeof FIELDS

const toKey = (suffix: string): string =>
  `queue${suffix.replace(/(^|-)([a-z])/g, (_, __, letter: string) => letter.toUpperCase())}`

/** Attributes to spread on the button; empty values are left out. */
export const toQueueAddAttributes = (
  request: QueueAddRequest
): Record<string, string> => {
  const attributes: Record<string, string> = { 'data-queue-add': request.kind }
  for (const [field, suffix] of Object.entries(FIELDS)) {
    const value = (request as unknown as Record<string, unknown>)[field]
    if (typeof value === 'number') {
      attributes[`data-queue-${suffix}`] = String(value)
    } else if (typeof value === 'string' && value !== '') {
      attributes[`data-queue-${suffix}`] = value
    }
  }
  return attributes
}

const KINDS = new Set(['music', 'anime', 'manga', 'episode', 'chapter'])

const REQUIRED: Record<QueueAddRequest['kind'], readonly Field[]> = {
  music: ['audioUrl', 'title'],
  anime: ['malId', 'title'],
  manga: ['malId', 'title'],
  episode: ['malId', 'number', 'animeTitle'],
  chapter: ['malId', 'chapterId', 'number', 'title', 'language'],
}

const NUMBERS = new Set<Field>(['malId', 'number'])

/** Reads the request back from `dataset`; `undefined` when incomplete. */
export const readQueueAddRequest = (
  dataset: DOMStringMap
): QueueAddRequest | undefined => {
  const kind = dataset.queueAdd
  if (!kind || !KINDS.has(kind)) return undefined
  const request: Record<string, unknown> = { kind }
  for (const [field, suffix] of Object.entries(FIELDS) as [Field, string][]) {
    const raw = dataset[toKey(suffix)]
    if (raw === undefined || raw === '') continue
    if (!NUMBERS.has(field)) request[field] = raw
    else if (Number.isFinite(Number(raw))) request[field] = Number(raw)
  }
  const required = REQUIRED[kind as QueueAddRequest['kind']]
  if (required.some((field) => request[field] === undefined)) return undefined
  return request as unknown as QueueAddRequest
}
