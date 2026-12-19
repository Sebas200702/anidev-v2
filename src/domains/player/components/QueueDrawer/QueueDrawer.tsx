/**
 * QueueDrawer — store-connected queue drawer, mounted by the shell.
 *
 * @module domains/player/components/QueueDrawer/QueueDrawer
 */
import { QueueColumn } from '@player/components/QueueColumn'
import { usePlayerStore } from '@player/stores/use-player-store'
import { useEffect, useRef } from 'react'
import { closeQueue, getVisibleColumn } from './open-queue'
import { QueueDrawerView } from './QueueDrawerView'
import { useElementKeys } from './use-element-keys'

/**
 * Opens from the mini-player, the bars and the phone queue peek whenever no
 * queue column is on screen (pages without one, or below `lg`).
 */
export function QueueDrawer() {
  const isOpen = usePlayerStore((state) => state.ui.isQueueOpen)
  const hasItems = usePlayerStore((state) => state.queue.order.length > 0)
  const panelRef = useRef<HTMLElement>(null)
  // A visible column already shows the queue (`openQueue` focuses it).
  const isShown = isOpen && hasItems && getVisibleColumn() === null

  useEffect(() => {
    if (isShown) panelRef.current?.focus({ preventScroll: true })
  }, [isShown])
  useElementKeys(
    panelRef,
    (event) => {
      if (event.key === 'Escape') closeQueue()
    },
    { isActive: isShown }
  )
  if (!isShown) return null

  return (
    <QueueDrawerView panelRef={panelRef} onClose={closeQueue}>
      <QueueColumn />
    </QueueDrawerView>
  )
}
