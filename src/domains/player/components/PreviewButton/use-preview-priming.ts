/**
 * Buffers a card's audio ahead of its preview button's click.
 *
 * @module domains/player/components/PreviewButton/use-preview-priming
 * @remarks
 * Priming is only a hint: it never plays. The audio is buffered while the
 * button's card is in view (and again after its own preview ended), and when
 * the pointer enters the card. Leaving the viewport frees it.
 */
import { observePreviewTarget, previewSlot } from '@player/services/preview'
import type { PreviewSource } from '@player/services/preview'
import { type RefObject, useEffect, useRef } from 'react'

const CARD = '[data-preview-card]'

/**
 * @param ref - The preview button
 * @param musicId - Track of the button
 * @param source - What the card knows about its audio
 * @param isActive - `true` while this track's preview loads or plays
 */
export const usePreviewPriming = (
  ref: RefObject<HTMLElement | null>,
  musicId: number,
  source: PreviewSource,
  isActive: boolean
): void => {
  const isVisible = useRef(false)
  const latest = useRef(source)
  latest.current = source

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const prime = () => previewSlot.prime(musicId, latest.current)
    const stopObserving = observePreviewTarget(element, {
      onVisible() {
        isVisible.current = true
        prime()
      },
      onHidden() {
        isVisible.current = false
        previewSlot.release(musicId)
      },
    })
    const card = element.closest(CARD)
    card?.addEventListener('pointerenter', prime)
    return () => {
      card?.removeEventListener('pointerenter', prime)
      stopObserving()
    }
  }, [ref, musicId])

  useEffect(() => {
    // Its element was spent by the preview: buffer a new one for a replay.
    if (!isActive && isVisible.current)
      previewSlot.prime(musicId, latest.current)
  }, [isActive, musicId])
}
