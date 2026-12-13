/**
 * @module domains/music/components/music-page/helpers
 * @remarks Pure rules of the song page script, kept apart from the DOM so
 * they can be tested: when the player docks on the page, which item a click
 * plays, the label of the play button and the next like state.
 */
import type { MediaItem, MusicItem } from '@player/types'

/** What the dock slot should do when the current item changes. */
export type DockAction = 'mount' | 'unmount' | 'none'

/**
 * The player docks on the page only while this song is the current item; it
 * leaves when another song (or nothing) takes over.
 */
export const getDockAction = ({
  currentId,
  pageId,
  isMounted,
}: {
  currentId: string | undefined
  pageId: string
  isMounted: boolean
}): DockAction => {
  const isThisSong = currentId === pageId
  if (isThisSong && !isMounted) return 'mount'
  if (!isThisSong && isMounted) return 'unmount'
  return 'none'
}

/** A version/resolution/mode picked in the versions block. */
export interface PlayChoice {
  mode: 'audio' | 'video'
  version: number
  resolution: string
}

const createUid = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `music-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

/** The item to hand the queue: a fresh uid and, optionally, the viewer's choice. */
export const buildPlayItem = (
  item: MusicItem,
  choice?: PlayChoice
): MusicItem => ({
  ...item,
  uid: createUid(),
  payload: choice ? { ...item.payload, ...choice } : { ...item.payload },
})

/** Narrows a dock item to music. */
export const isMusicItem = (item: MediaItem | null): item is MusicItem =>
  item?.kind === 'music'

/** Label of the hero button for the playback state of this song. */
export const getPlayLabel = ({
  isThisSong,
  status,
}: {
  isThisSong: boolean
  status: string
}): string => {
  if (!isThisSong) return 'Reproducir'
  if (status === 'playing') return 'Pausar'
  if (status === 'paused') return 'Continuar'
  return 'Preparando…'
}

/** State of the like button. */
export interface LikeView {
  isLiked: boolean
  count: number
}

/** Optimistic result of pressing the like button. */
export const applyLike = ({ isLiked, count }: LikeView): LikeView => ({
  isLiked: !isLiked,
  count: Math.max(count + (isLiked ? -1 : 1), 0),
})
