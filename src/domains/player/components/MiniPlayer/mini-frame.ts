/**
 * DOM-facing helpers of the mini-player card (frame, saved position, settle).
 *
 * @module domains/player/components/MiniPlayer/mini-frame
 */
import { MINI_MARGIN_PX } from '@player/constants'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MiniPlace } from '@player/types'
import {
  type MiniFrame,
  nearestCorner,
  type PercentPosition,
  placePosition,
  toPixels,
} from '@player/utils/mini-position'
import { requestLayerSync } from '@player/components/MediaShell/layer-sync'

const SETTLE_MS = 240

const getTopInset = () =>
  (document.querySelector('header')?.getBoundingClientRect().height ?? 0) +
  MINI_MARGIN_PX / 2

/** Viewport, card size and header space the geometry depends on. */
export const readFrame = (card: HTMLElement): MiniFrame => ({
  viewport: { width: window.innerWidth, height: window.innerHeight },
  size: { width: card.offsetWidth, height: card.offsetHeight },
  topInset: getTopInset(),
})

/** Moves the card to `position` with the settle animation. */
export const settleCard = (card: HTMLElement, position: PercentPosition) => {
  const { left, top } = toPixels(position, readFrame(card))
  card.dataset.settling = ''
  card.style.transform = `translate3d(${left}px, ${top}px, 0)`
  requestLayerSync(SETTLE_MS)
  setTimeout(() => delete card.dataset.settling, SETTLE_MS)
}

/** Stores a position in the prefs (persisted by the store). */
export const savePosition = ({ x, y }: PercentPosition) =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, mini: { ...state.prefs.mini, x, y } },
  }))

/**
 * Leaves the card where it was dropped: there when its place is free, in the
 * nearest corner otherwise (which becomes its place).
 */
export const dropAt = (
  dropped: PercentPosition,
  place: MiniPlace
): PercentPosition => {
  const next = place === 'free' ? place : nearestCorner(dropped)
  const position = placePosition(dropped, next)
  playerStore.setState((state) => ({
    prefs: {
      ...state.prefs,
      mini: { ...state.prefs.mini, ...position, place: next },
    },
  }))
  return position
}

/** Stores the card width (px) in the prefs. */
export const saveWidth = (width: number) =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, mini: { ...state.prefs.mini, width } },
  }))

/** Width saved in the prefs, in px. */
export const savedWidth = (): number => playerStore.getState().prefs.mini.width

/** Where the card sits: its corner, or where it was dropped. */
export const savedPosition = (): PercentPosition => {
  const { x, y, place } = playerStore.getState().prefs.mini
  return placePosition({ x, y }, place)
}
