/**
 * Keeps the mini player away for whoever turned it off.
 *
 * @module domains/player/utils/mini-policy/util
 * @remarks
 * It only acts on what the viewer leaves behind by going to another page.
 * Something started from a card has no other controls, so it still shows.
 */
import type { LayerMode, MediaItem, PlayerPrefs } from '@player/types'

export interface MiniPolicyInput {
  /** Mode the dock asks for, and the one on screen. */
  wanted: LayerMode
  shown: LayerMode
  current: MediaItem | undefined
  mini: PlayerPrefs['mini']
  /** The page's own player scrolled out of view. */
  isFloating: boolean
  /** The preferences changed while the mini player was showing. */
  isRetuned?: boolean
  /** Nothing is running: what a reload restores, paused, nobody started it. */
  isResting?: boolean
  /** The viewer closed it on this item. */
  isDismissed?: boolean
}

export interface MiniPolicy {
  layerMode: LayerMode
  /** The viewer left the player and asked for silence. */
  shouldPause: boolean
}

const isAllowed = (
  { isEnabled, kinds }: PlayerPrefs['mini'],
  item: MediaItem | undefined
) =>
  isEnabled && (!item || item.kind === 'trailer' || kinds.includes(item.kind))

/** Creates the rule; it remembers what was left hidden. */
export const createMiniPolicy = () => {
  let left: { uid: string; isSound: boolean } | undefined

  return ({
    wanted,
    shown,
    current,
    mini,
    isFloating,
    isRetuned = false,
    isResting = false,
    isDismissed = false,
  }: MiniPolicyInput): MiniPolicy => {
    if (wanted === 'mini' && isDismissed && isResting)
      return { layerMode: 'hidden', shouldPause: false }
    if (wanted !== 'mini' || !current || isAllowed(mini, current)) {
      left = undefined
      return { layerMode: wanted, shouldPause: false }
    }
    if (isFloating) return { layerMode: 'docked', shouldPause: false }
    // Turning it off with the mini open leaves it like leaving the page.
    if (shown === 'docked' || (isRetuned && shown === 'mini')) {
      left = { uid: current.uid, isSound: mini.onLeave === 'sound' }
      return { layerMode: 'hidden', shouldPause: !left.isSound }
    }
    // A reload restores the queue paused: it is not a choice to show it.
    if (isResting && shown === 'hidden')
      return { layerMode: 'hidden', shouldPause: false }
    // With sound, the queue goes on and the next item stays hidden too.
    const isLeft = left && (left.isSound || left.uid === current.uid)
    return { layerMode: isLeft ? 'hidden' : wanted, shouldPause: false }
  }
}
