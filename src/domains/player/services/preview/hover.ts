/**
 * Hover and long-press intent that starts a card's preview.
 *
 * @module domains/player/services/preview/hover
 * @remarks
 * A mouse that stays over a card for 600 ms starts its preview; leaving
 * first cancels it (no request is made before the intent fires) and leaving
 * a card whose preview this controller started stops it, which resumes the
 * main player. A touch that stays 500 ms starts it and keeps it playing after
 * the finger lifts. Starting a preview always replaces the previous one, so
 * only one plays. A preview the viewer started from a button is never stopped
 * by a hover leaving.
 */
import { PREVIEW_HOVER_MS, PREVIEW_PRESS_MS } from './constants'
import type { PreviewSlot } from './service'

/** Collaborators of {@link createHoverPreview}. */
export interface HoverDeps {
  slot: Pick<PreviewSlot, 'start' | 'stop'>
  /** Track the slot is previewing right now, if any. */
  getActiveId: () => number | undefined
  /** The "Vista previa al pasar el cursor" preference (hover only). */
  isHoverEnabled: () => boolean
  hoverMs?: number
  pressMs?: number
}

/** Running controller; keys identify cards (any value that compares by `===`). */
export interface HoverPreview<K> {
  enter(key: K, musicId: number): void
  leave(key: K): void
  pressStart(key: K, musicId: number): void
  pressEnd(key: K): void
  /** Key of the card whose preview this controller started. */
  getOwnedKey(): K | undefined
  /** `true` once after a long press fired (to swallow its click). */
  consumeFired(): boolean
  /** Cancels a pending intent. */
  cancel(): void
}

/** Creates the controller. */
export const createHoverPreview = <K = unknown>(
  deps: HoverDeps
): HoverPreview<K> => {
  const hoverMs = deps.hoverMs ?? PREVIEW_HOVER_MS
  const pressMs = deps.pressMs ?? PREVIEW_PRESS_MS
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: K | undefined
  let owned: { key: K; id: number } | undefined
  let hasFired = false

  const cancel = () => {
    clearTimeout(timer)
    timer = undefined
    pending = undefined
  }

  const arm = (key: K, musicId: number, delay: number, isPress: boolean) => {
    cancel()
    pending = key
    timer = setTimeout(() => {
      timer = undefined
      pending = undefined
      owned = { key, id: musicId }
      hasFired = isPress
      void deps.slot.start(musicId)
    }, delay)
  }

  return {
    enter(key, musicId) {
      if (deps.isHoverEnabled()) arm(key, musicId, hoverMs, false)
    },
    leave(key) {
      if (pending === key) cancel()
      if (owned?.key !== key) return
      const { id } = owned
      owned = undefined
      if (deps.getActiveId() === id) deps.slot.stop()
    },
    pressStart: (key, musicId) => arm(key, musicId, pressMs, true),
    pressEnd(key) {
      if (pending === key) cancel()
    },
    getOwnedKey: () => owned?.key,
    consumeFired() {
      const value = hasFired
      hasFired = false
      return value
    },
    cancel,
  }
}
