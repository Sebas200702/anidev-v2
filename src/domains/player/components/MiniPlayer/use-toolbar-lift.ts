/**
 * Lifts the floating site toolbar while the mini-player sits on top of it.
 *
 * @module domains/player/components/MiniPlayer/use-toolbar-lift
 * @remarks
 * Publishes `--player-mini-lift` (px from the viewport bottom the toolbar must
 * clear) on `<html>`; the toolbar reads it in its `bottom`. It is `0px` when the
 * card is hidden, away from the bottom-right corner or replaced by the bar.
 */
import { getToolbarLift } from '@player/utils/toolbar-lift'
import { type RefObject, useEffect } from 'react'

const VAR = '--player-mini-lift'
const measure = (card: HTMLElement) =>
  card.getClientRects().length === 0
    ? 0
    : getToolbarLift(card.getBoundingClientRect(), {
        width: window.innerWidth,
        height: window.innerHeight,
      })

/** Keeps `--player-mini-lift` in step with the card while `isActive`. */
export const useToolbarLift = (
  cardRef: RefObject<HTMLElement | null>,
  isActive: boolean
) => {
  useEffect(() => {
    const card = cardRef.current
    const root = document.documentElement
    if (!isActive || !card) return
    const update = () => root.style.setProperty(VAR, `${measure(card)}px`)
    update()
    const resize = new ResizeObserver(update)
    resize.observe(card)
    const moved = new MutationObserver(update)
    moved.observe(card, { attributes: true, attributeFilter: ['style'] })
    window.addEventListener('resize', update)
    return () => {
      resize.disconnect()
      moved.disconnect()
      window.removeEventListener('resize', update)
      root.style.removeProperty(VAR)
    }
  }, [cardRef, isActive])
}
