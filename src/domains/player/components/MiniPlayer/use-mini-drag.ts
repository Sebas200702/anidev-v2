/**
 * Free drag, snap and keyboard move of the mini-player card.
 *
 * @module domains/player/components/MiniPlayer/use-mini-drag
 * @remarks
 * Pointer Events with `setPointerCapture`; while dragging only `transform`
 * changes, in `requestAnimationFrame`, with no React re-render. On release
 * the position is clamped and stored as viewport percentages; a card that
 * lives in a corner goes to the nearest one. The media layer follows through `requestLayerSync`.
 */
import { clientText } from '@shared/i18n/translate/client'
import { MINI_DRAG_THRESHOLD_PX } from '@player/constants'
import { playerStore } from '@player/stores/use-player-store/store'
import {
  describePosition,
  type MoveKey,
  moveByKey,
  toPercent,
  toPixels,
} from '@player/utils/mini-position'
import { type RefObject, useLayoutEffect, useState } from 'react'
import { requestLayerSync } from '@player/components/MediaShell/layer-sync'
import { readFrame, savedPosition, dropAt, settleCard } from './mini-frame'

const ARROWS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

/**
 * Wires dragging to `cardRef` while `isActive`.
 *
 * @returns the text to announce after an Alt+arrow move of the card
 */
export const useMiniDrag = (
  cardRef: RefObject<HTMLDivElement | null>,
  isActive: boolean
) => {
  const [announcement, setAnnouncement] = useState('')

  useLayoutEffect(() => {
    const card = cardRef.current
    if (!isActive || !card) return
    let drag: { x: number; y: number; left: number; top: number } | undefined
    let pending: { left: number; top: number } | undefined
    let frame = 0

    const place = (pixels: { left: number; top: number }) => {
      card.style.transform = `translate3d(${pixels.left}px, ${pixels.top}px, 0)`
      requestLayerSync()
    }
    const flush = () => {
      frame = 0
      if (pending) place(pending)
    }
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element
      if (event.button !== 0 || target.closest('button')) return
      if (!target.closest('[data-mini-drag]')) return
      const origin = toPixels(savedPosition(), readFrame(card))
      drag = { x: event.clientX, y: event.clientY, ...origin }
      pending = undefined
    }
    const onMove = (event: PointerEvent) => {
      if (!drag) return
      const dx = event.clientX - drag.x
      const dy = event.clientY - drag.y
      if (!pending && Math.hypot(dx, dy) < MINI_DRAG_THRESHOLD_PX) return
      // Only once it moves: capturing the press would send the double click of
      // the media to the card.
      if (!pending) card.setPointerCapture(event.pointerId)
      pending = { left: drag.left + dx, top: drag.top + dy }
      frame ||= requestAnimationFrame(flush)
    }
    const onUp = () => {
      if (!drag) return
      drag = undefined
      cancelAnimationFrame(frame)
      frame = 0
      if (!pending) return
      const frameInfo = readFrame(card)
      const { place } = playerStore.getState().prefs.mini
      const dropped = toPercent(pending, frameInfo)
      pending = undefined
      const position = dropAt(dropped, place)
      settleCard(card, position)
    }
    const onResize = () => place(toPixels(savedPosition(), readFrame(card)))
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || !ARROWS.has(event.key)) return
      event.preventDefault()
      const { place: preferred } = playerStore.getState().prefs.mini
      const moved = moveByKey(
        savedPosition(),
        event.key as MoveKey,
        // A card that lives in corners goes from one to the next.
        event.shiftKey || preferred !== 'free',
        readFrame(card)
      )
      const position = dropAt(moved, preferred)
      settleCard(card, position)
      setAnnouncement(
        clientText('Mini player {position}', {
          position: describePosition(position),
        })
      )
    }

    // The browser would drag the picture, or select the page, instead.
    const refuse = (event: Event) => event.preventDefault()

    onResize()
    card.addEventListener('dragstart', refuse)
    card.addEventListener('selectstart', refuse)
    card.addEventListener('pointerdown', onDown)
    // On the window: a fast pointer is out of the card before it is captured.
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    card.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(frame)
      card.removeEventListener('dragstart', refuse)
      card.removeEventListener('selectstart', refuse)
      card.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      card.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
    }
  }, [cardRef, isActive])

  return { announcement }
}
