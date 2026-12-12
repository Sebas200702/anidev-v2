/**
 * Free drag, snap and keyboard move of the mini-player card.
 *
 * @module domains/player/components/MiniPlayer/use-mini-drag
 * @remarks
 * Pointer Events with `setPointerCapture`; while dragging only `transform`
 * changes, in `requestAnimationFrame`, with no React re-render. On release
 * the position is clamped, snapped per `prefs.mini.snap` and stored as
 * viewport percentages. The media layer follows through `requestLayerSync`.
 */
import { MINI_DRAG_THRESHOLD_PX, MINI_MARGIN_PX } from '@player/constants'
import { playerStore } from '@player/stores/use-player-store/store'
import {
  describePosition,
  type MiniFrame,
  type MoveKey,
  moveByKey,
  type PercentPosition,
  snapPosition,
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

const SETTLE_MS = 240
const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']

const getTopInset = () =>
  (document.querySelector('header')?.getBoundingClientRect().height ?? 0) +
  MINI_MARGIN_PX / 2

const readFrame = (card: HTMLElement): MiniFrame => ({
  viewport: { width: window.innerWidth, height: window.innerHeight },
  size: { width: card.offsetWidth, height: card.offsetHeight },
  topInset: getTopInset(),
})

/** Moves the card to `position` with the settle animation. */
const settleCard = (card: HTMLElement, position: PercentPosition) => {
  const { left, top } = toPixels(position, readFrame(card))
  card.dataset.settling = ''
  card.style.transform = `translate3d(${left}px, ${top}px, 0)`
  requestLayerSync(SETTLE_MS)
  setTimeout(() => delete card.dataset.settling, SETTLE_MS)
}

const savePosition = ({ x, y }: PercentPosition) =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, mini: { ...state.prefs.mini, x, y } },
  }))

const savedPosition = (): PercentPosition => {
  const { x, y } = playerStore.getState().prefs.mini
  return { x, y }
}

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
      const { snap } = playerStore.getState().prefs.mini
      const position = snapPosition(toPercent(pending, frameInfo), snap)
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
      if (!card || !event.altKey || !ARROWS.includes(event.key)) return
      event.preventDefault()
      const position = moveByKey(
        savedPosition(),
        event.key as MoveKey,
        event.shiftKey,
        readFrame(card)
      )
      savePosition(position)
      settleCard(card, position)
      setAnnouncement(`Mini-reproductor ${describePosition(position)}`)
    },
    [cardRef]
  )

  return { onKeyDown, announcement }
}
