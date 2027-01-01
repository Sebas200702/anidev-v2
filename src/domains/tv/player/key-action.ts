/**
 * What a key of the remote does in the TV player.
 *
 * @module domains/tv/player/key-action
 * @remarks
 * The player is a stack of layers and Back always closes the top one: the
 * settings, then the controls, then a card over the video, then the player.
 * Keys with no action here fall through to the focus engine, which moves
 * between the buttons of the layer on screen.
 */
import type { TvKey } from '@tv/focus'

/** Layer on screen, from the bare video up. */
export type PlayerLayer = 'video' | 'controls' | 'settings'

export type PlayerAction =
  | { type: 'toggle' }
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'scrub'; direction: -1 | 1 }
  | { type: 'commit-scrub' }
  | { type: 'show-controls' }
  | { type: 'hide-controls' }
  | { type: 'close-settings' }
  | { type: 'dismiss-prompt' }
  | { type: 'leave' }
  | { type: 'next' }
  | { type: 'previous' }

export interface PlayerKeyContext {
  layer: PlayerLayer
  /**
   * What is offered over the video: a `ticket` has one button (skip, start
   * over), a `card` has two (next episode, resume).
   */
  prompt: 'none' | 'ticket' | 'card'
  /** The focus is on the timeline of the controls. */
  isOnTimeline: boolean
  /** A seek is being chosen and was not applied yet. */
  isScrubbing: boolean
}

/** Media keys do the same whatever is on screen. */
const MEDIA: Partial<Record<TvKey, PlayerAction>> = {
  'play-pause': { type: 'toggle' },
  play: { type: 'play' },
  pause: { type: 'pause' },
  stop: { type: 'leave' },
  rewind: { type: 'scrub', direction: -1 },
  forward: { type: 'scrub', direction: 1 },
  next: { type: 'next' },
  previous: { type: 'previous' },
}

const resolveBack = ({ layer, prompt }: PlayerKeyContext): PlayerAction => {
  if (layer === 'settings') return { type: 'close-settings' }
  if (layer === 'controls') return { type: 'hide-controls' }
  return prompt === 'card' ? { type: 'dismiss-prompt' } : { type: 'leave' }
}

/** @returns The action, or `undefined` to let the focus engine act */
export const resolvePlayerKey = (
  key: TvKey,
  context: PlayerKeyContext
): PlayerAction | undefined => {
  const media = MEDIA[key]
  if (media) return media
  if (key === 'back') return resolveBack(context)
  const { layer, prompt, isOnTimeline, isScrubbing } = context
  if (layer === 'settings') return undefined

  if (layer === 'controls') {
    if (!isOnTimeline) return undefined
    if (key === 'enter')
      return { type: isScrubbing ? 'commit-scrub' : 'toggle' }
    if (key === 'left') return { type: 'scrub', direction: -1 }
    if (key === 'right') return { type: 'scrub', direction: 1 }
    return undefined
  }
  if (key === 'up' || key === 'down') return { type: 'show-controls' }
  // The offer has the focus: Enter presses it, and the arrows change button
  // where there are two.
  if (key === 'enter') return prompt === 'none' ? { type: 'toggle' } : undefined
  if (prompt === 'card') return undefined
  return { type: 'scrub', direction: key === 'left' ? -1 : 1 }
}
