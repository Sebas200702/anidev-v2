/**
 * Buffers the audio of a preview card while it is in view.
 *
 * @module domains/player/services/preview/visibility
 * @remarks
 * With no hover to signal intent, a card that stays in view for a moment gets
 * its audio buffered (`onVisible`) and loses it when it leaves (`onHidden`),
 * so the preview button answers a click at once. Nothing here plays audio.
 * Data-saver connections skip the buffering.
 */
import { PREVIEW_VISIBLE_DELAY_MS, PREVIEW_VISIBLE_MARGIN } from './constants'

/** Callbacks of {@link observePreviewTarget}. */
export interface PreviewTargetHandlers {
  onVisible: () => void
  onHidden: () => void
}

/** Collaborators of {@link observePreviewTarget}; defaults are the browser's. */
export interface PreviewTargetDeps {
  createObserver?: typeof IntersectionObserver
  delayMs?: number
  isSaveData?: () => boolean
}

/** `true` when the connection asks to save data. */
export const hasSaveData = (): boolean =>
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    ?.saveData === true

/**
 * Calls `onVisible` once `element` has stayed in view for the delay and
 * `onHidden` when it leaves (or the observer is disconnected).
 *
 * @returns Stops observing and fires `onHidden` for a visible element
 */
export const observePreviewTarget = (
  element: Element,
  { onVisible, onHidden }: PreviewTargetHandlers,
  deps: PreviewTargetDeps = {}
): (() => void) => {
  const Observer = deps.createObserver ?? globalThis.IntersectionObserver
  if (!Observer) return () => {}
  const delayMs = deps.delayMs ?? PREVIEW_VISIBLE_DELAY_MS
  const isSaveData = deps.isSaveData ?? hasSaveData
  let timer: ReturnType<typeof setTimeout> | undefined
  let isVisible = false

  const hide = () => {
    clearTimeout(timer)
    timer = undefined
    if (!isVisible) return
    isVisible = false
    onHidden()
  }
  const observer = new Observer(
    (entries) => {
      const entry = entries.at(-1)
      if (!entry) return
      if (!entry.isIntersecting) return hide()
      if (isVisible || timer !== undefined || isSaveData()) return
      timer = setTimeout(() => {
        timer = undefined
        isVisible = true
        onVisible()
      }, delayMs)
    },
    { rootMargin: PREVIEW_VISIBLE_MARGIN }
  )
  observer.observe(element)
  return () => {
    observer.disconnect()
    hide()
  }
}
