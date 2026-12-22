/**
 * How the mini-player's queue button opens the queue.
 *
 * @module domains/player/components/QueueDrawer/open-queue
 * @remarks
 * Pages with a dock show the queue as a column: the button scrolls to it and
 * focuses it. Any other page toggles the drawer.
 */
import { playerStore } from '@player/stores/use-player-store/store'

/** Focuses the page's queue column, or toggles the drawer without one. */
/**
 * The page's queue column when it is on screen. Below `lg` the column is
 * hidden (the phone peek stands in for it), so the drawer opens instead.
 */
export const getVisibleColumn = (): HTMLElement | null => {
  const column = document.querySelector<HTMLElement>(
    '[data-player-queue], [data-room-panel]'
  )
  return column && column.getClientRects().length > 0 ? column : null
}

export const openQueue = (): void => {
  const column = getVisibleColumn()
  if (column) {
    column.scrollIntoView({ block: 'center' })
    column.focus({ preventScroll: true })
    return
  }
  playerStore.setState((state) => ({
    ui: { ...state.ui, isQueueOpen: !state.ui.isQueueOpen },
  }))
}

/** Closes the drawer. */
export const closeQueue = (): void =>
  playerStore.setState((state) => ({
    ui: { ...state.ui, isQueueOpen: false },
  }))
