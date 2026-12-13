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
export const openQueue = (): void => {
  const column = document.querySelector<HTMLElement>('[data-player-queue]')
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
