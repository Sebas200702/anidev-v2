/**
 * Corner resize and double-click size toggle of the mini-player card.
 *
 * @module domains/player/components/MiniPlayer/use-mini-resize
 * @remarks
 * Only the width is stored: the media is `aspect-video`, so the 16:9 is kept
 * by construction. While dragging the width is written to the card's
 * `--mini-w` variable (no re-render); the position is re-clamped on release
 * and the media layer follows through `requestLayerSync`.
 */
import { MINI_KEY_STEP_PX } from '@player/constants'
import { resizeWidth, toggleWidth } from '@player/utils/mini-size'
import {
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
} from 'react'
import { requestLayerSync } from '@player/components/MediaShell/layer-sync'
import { savedPosition, savedWidth, saveWidth, settleCard } from './mini-frame'

const applyWidth = (card: HTMLElement, width: number) => {
  card.style.setProperty('--mini-w', `${width}px`)
  requestLayerSync()
}

const commit = (card: HTMLElement, width: number) => {
  applyWidth(card, width)
  saveWidth(width)
  settleCard(card, savedPosition())
}

/** Handlers for the resize handle and the media's double click. */
export const useMiniResize = (cardRef: RefObject<HTMLDivElement | null>) => {
  const onResizeDown = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      const card = cardRef.current
      if (!card || event.button !== 0) return
      event.preventDefault()
      const handle = event.currentTarget
      const startX = event.clientX
      const startWidth = card.offsetWidth
      let width = startWidth
      handle.setPointerCapture(event.pointerId)
      const onMove = (move: globalThis.PointerEvent) => {
        width = resizeWidth(
          startWidth,
          move.clientX - startX,
          window.innerWidth
        )
        applyWidth(card, width)
      }
      const onUp = () => {
        handle.removeEventListener('pointermove', onMove)
        handle.removeEventListener('pointerup', onUp)
        handle.removeEventListener('pointercancel', onUp)
        commit(card, width)
      }
      handle.addEventListener('pointermove', onMove)
      handle.addEventListener('pointerup', onUp)
      handle.addEventListener('pointercancel', onUp)
    },
    [cardRef]
  )

  const onResizeKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      const card = cardRef.current
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
      if (!card || !step) return
      event.preventDefault()
      commit(
        card,
        resizeWidth(card.offsetWidth, step * MINI_KEY_STEP_PX, innerWidth)
      )
    },
    [cardRef]
  )

  const onToggleSize = useCallback(() => {
    const card = cardRef.current
    if (card) commit(card, toggleWidth(savedWidth(), window.innerWidth))
  }, [cardRef])

  return { onResizeDown, onResizeKeyDown, onToggleSize }
}
