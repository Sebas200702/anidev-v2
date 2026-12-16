/**
 * Buffers a card's audio on intent, ahead of its preview button's click.
 *
 * @module domains/player/components/PreviewButton/use-preview-priming
 * @remarks
 * Priming is only a hint: it never plays. Visibility alone never primes (it
 * wasted bandwidth and connections); the audio is buffered when the pointer
 * enters the card, focus lands in it or a touch starts on it, never under
 * Save-Data. An abandoned hover or focus frees the element again unless the
 * track is active. After its own preview ended the element is re-primed for
 * a replay only while the pointer or focus is still on the card.
 */
import { hasSaveData, previewSlot } from '@player/services/preview'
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
  const isHovered = useRef(false)
  const isFocused = useRef(false)
  const isActiveRef = useRef(isActive)
  isActiveRef.current = isActive
  const latest = useRef(source)
  latest.current = source

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const card = element.closest(CARD)
    const prime = () => {
      if (!hasSaveData()) previewSlot.prime(musicId, latest.current)
    }
    const releaseIfIdle = () => {
      const isNear = isHovered.current || isFocused.current
      if (!isNear && !isActiveRef.current) previewSlot.release(musicId)
    }
    const onEnter = () => {
      isHovered.current = true
      prime()
    }
    const onLeave = (event: Event) => {
      // A touch pointer leaves right before its click: keep the element.
      if ((event as PointerEvent).pointerType === 'touch') return
      isHovered.current = false
      releaseIfIdle()
    }
    const onFocusIn = () => {
      isFocused.current = true
      prime()
    }
    const onFocusOut = (event: Event) => {
      const next = (event as FocusEvent).relatedTarget
      if (next instanceof Node && card?.contains(next)) return
      isFocused.current = false
      releaseIfIdle()
    }
    const touchTarget = card ?? element
    card?.addEventListener('pointerenter', onEnter)
    card?.addEventListener('pointerleave', onLeave)
    card?.addEventListener('focusin', onFocusIn)
    card?.addEventListener('focusout', onFocusOut)
    touchTarget.addEventListener('touchstart', prime, { passive: true })
    return () => {
      card?.removeEventListener('pointerenter', onEnter)
      card?.removeEventListener('pointerleave', onLeave)
      card?.removeEventListener('focusin', onFocusIn)
      card?.removeEventListener('focusout', onFocusOut)
      touchTarget.removeEventListener('touchstart', prime)
    }
  }, [ref, musicId])

  useEffect(() => {
    // Its element was spent by the preview: buffer a new one for a replay.
    const isNear = isHovered.current || isFocused.current
    if (!isActive && isNear && !hasSaveData())
      previewSlot.prime(musicId, latest.current)
  }, [isActive, musicId])
}
