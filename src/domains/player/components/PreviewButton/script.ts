/**
 * Delegated controller for every 30 s preview button on the page.
 *
 * @module domains/player/components/PreviewButton/script
 * @remarks
 * One set of document listeners and one `previewStore` subscription drive all
 * `[data-preview-btn]` controls without hydrating React islands. Position ticks
 * touch only the active track's button(s). Intent priming (`pointerenter`,
 * `focusin`, `touchstart` on `[data-preview-card]`, plus `pointerdown` /
 * `focusin` on the button itself) buffers audio ahead of a click without ever
 * starting playback on hover or under Save-Data.
 */
import {
  hasSaveData,
  previewSlot,
  previewStore,
} from '@player/services/preview'
import type { PreviewState } from '@player/services/preview'
import { createCardIntent } from './card-intent'
import {
  BUTTON_SELECTOR,
  applyButtonState,
  buttonsForTrack,
  endedTrackId,
  isSlotActive,
  readMeta,
  syncAllButtons,
} from './button-state'

let disposeCurrent: (() => void) | undefined

/**
 * Installs one delegated listener set and store subscription for all preview
 * buttons on the page.
 *
 * @remarks Idempotent: a second call replaces the previous listeners.
 * @returns A disposer that removes all listeners and the store subscription.
 */
export const initPreviewButtons = (): (() => void) => {
  disposeCurrent?.()

  const {
    onPointerDown,
    onPointerEnter,
    onPointerLeave,
    onFocusIn,
    onFocusOut,
    onTouchStart,
    reprimeEndedTrack,
  } = createCardIntent()

  const onClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest<HTMLButtonElement>(BUTTON_SELECTOR)
    if (!button || button.disabled) return
    const meta = readMeta(button)
    if (!meta) return
    const state = previewStore.getState()
    const isActive =
      state.musicId === meta.musicId && isSlotActive(state.status)
    if (isActive) previewSlot.stop()
    else void previewSlot.start(meta.musicId, meta.source)
  }

  const onStoreChange = (state: PreviewState, prev: PreviewState): void => {
    const affected = new Set<number>()
    if (prev.musicId !== undefined) affected.add(prev.musicId)
    if (state.musicId !== undefined) affected.add(state.musicId)

    for (const musicId of affected) {
      for (const button of buttonsForTrack(musicId)) {
        applyButtonState(button, state)
      }
    }

    // Re-prime a track that just finished if pointer or focus is still on its card.
    const endedId = endedTrackId(state, prev)
    if (endedId !== undefined && !hasSaveData()) reprimeEndedTrack(endedId)
  }

  document.addEventListener('click', onClick)
  document.addEventListener('pointerdown', onPointerDown)
  document.addEventListener('pointerenter', onPointerEnter, true)
  document.addEventListener('pointerleave', onPointerLeave, true)
  document.addEventListener('focusin', onFocusIn)
  document.addEventListener('focusout', onFocusOut)
  document.addEventListener('touchstart', onTouchStart, { passive: true })
  const unsubscribe = previewStore.subscribe(onStoreChange)
  syncAllButtons(previewStore.getState())

  const dispose = () => {
    unsubscribe()
    document.removeEventListener('click', onClick)
    document.removeEventListener('pointerdown', onPointerDown)
    document.removeEventListener('pointerenter', onPointerEnter, true)
    document.removeEventListener('pointerleave', onPointerLeave, true)
    document.removeEventListener('focusin', onFocusIn)
    document.removeEventListener('focusout', onFocusOut)
    document.removeEventListener('touchstart', onTouchStart)
  }
  disposeCurrent = dispose
  return dispose
}
