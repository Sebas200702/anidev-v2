/**
 * What a key of the remote does in the TV reader.
 *
 * @module domains/tv/player/reader-key
 * @remarks
 * Left and right turn pages the way the work is read; up and down move along
 * a strip, and bring the controls up where there is nothing to move along.
 * Keys with no action here go on to the focus engine.
 */
import type { ReadingDirection } from '@player/engines/manga'
import { resolveNavKey } from '@player/utils/manga-view'
import type { TvKey } from '@tv/focus'
import type { PlayerLayer } from './key-action'

export type ReaderAction =
  | { type: 'next-page' }
  | { type: 'previous-page' }
  | { type: 'scroll'; direction: -1 | 1 }
  | { type: 'show-controls' }
  | { type: 'hide-controls' }
  | { type: 'close-settings' }
  | { type: 'next-chapter' }
  | { type: 'previous-chapter' }
  | { type: 'leave' }

export interface ReaderKeyContext {
  /** `video` is the bare page. */
  layer: PlayerLayer
  /** A card (end of the chapter, no pages) has the focus. */
  hasPrompt: boolean
  /** Pages in a strip that scrolls down. */
  isStrip: boolean
  direction: ReadingDirection
}

const MEDIA: Partial<Record<TvKey, ReaderAction>> = {
  next: { type: 'next-chapter' },
  previous: { type: 'previous-chapter' },
  forward: { type: 'next-page' },
  rewind: { type: 'previous-page' },
  'play-pause': { type: 'show-controls' },
  stop: { type: 'leave' },
}

const turn = (key: 'left' | 'right', direction: ReadingDirection) => {
  const name = key === 'left' ? 'ArrowLeft' : 'ArrowRight'
  const isNext = resolveNavKey(name, false, direction) === 'next'
  return { type: isNext ? 'next-page' : 'previous-page' } as const
}

/** @returns The action, or `undefined` to let the focus engine act */
export const resolveReaderKey = (
  key: TvKey,
  { layer, hasPrompt, isStrip, direction }: ReaderKeyContext
): ReaderAction | undefined => {
  const media = MEDIA[key]
  if (media) return media
  if (key === 'back') {
    if (layer === 'settings') return { type: 'close-settings' }
    return { type: layer === 'controls' ? 'hide-controls' : 'leave' }
  }
  if (layer !== 'video' || hasPrompt) return undefined
  if (key === 'left' || key === 'right') return turn(key, direction)
  if (key === 'enter') return { type: 'show-controls' }
  if (key !== 'up' && key !== 'down') return undefined
  return isStrip
    ? { type: 'scroll', direction: key === 'up' ? -1 : 1 }
    : { type: 'show-controls' }
}
