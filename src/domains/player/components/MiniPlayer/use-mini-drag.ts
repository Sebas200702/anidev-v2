/**
 * Free drag, snap and keyboard move of the mini-player card.
 *
 * @module domains/player/components/MiniPlayer/use-mini-drag
 * @remarks
 * Pointer Events with `setPointerCapture`; while dragging only `transform`
 * changes, in `requestAnimationFrame`, with no React re-render. On release
 * the position is clamped, put in `prefs.mini.place` and stored as
 * viewport percentages. The media layer follows through `requestLayerSync`.
 */
import { MINI_DRAG_THRESHOLD_PX } from '@player/constants'
import { playerStore } from '@player/stores/use-player-store/store'
import {
  describePosition,
  type MoveKey,
  moveByKey,
  placePosition,
  toPercent,
  toPixels,
} from '@player/utils/mini-position'
import {
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useState,
} from 'react'
import { requestLayerSync } from '../MediaShell/layer-sync'
import {
  readFrame,
  savedPosition,
  savePosition,
  settleCard,
} from './mini-frame'

const ARROWS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

/**
 * Wires dragging to `cardRef` while `isActive`.
 *
 * @returns `onKeyDown` for the card (Alt+arrows) and the text to announce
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
      card.setPointerCapture(event.pointerId)
    }
    const onMove = (event: PointerEvent) => {
      if (!drag) return
      const dx = event.clientX - drag.x
      const dy = event.clientY - drag.y
      if (!pending && Math.hypot(dx, dy) < MINI_DRAG_THRESHOLD_PX) return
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
      const position = placePosition(toPercent(pending, frameInfo), place)
      pending = undefined
      savePosition(position)
      settleCard(card, position)
    }
    const onResize = () => place(toPixels(savedPosition(), readFrame(card)))

    onResize()
    card.addEventListener('pointerdown', onDown)
    card.addEventListener('pointermove', onMove)
    card.addEventListener('pointerup', onUp)
    card.addEventListener('pointercancel', onUp)
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(frame)
      card.removeEventListener('pointerdown', onDown)
      card.removeEventListener('pointermove', onMove)
      card.removeEventListener('pointerup', onUp)
      card.removeEventListener('pointercancel', onUp)
      window.removeEventListener('resize', onResize)
    }
  }, [cardRef, isActive])

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const card = cardRef.current
      if (!card || !event.altKey || !ARROWS.has(event.key)) return
      event.preventDefault()
      const { place } = playerStore.getState().prefs.mini
      const position = placePosition(
        moveByKey(
          savedPosition(),
          event.key as MoveKey,
          event.shiftKey,
          readFrame(card)
        ),
        place
      )
      savePosition(position)
      settleCard(card, position)
      setAnnouncement(`Mini player ${describePosition(position)}`)
    },
    [cardRef]
  )

  return { onKeyDown, announcement }
}
