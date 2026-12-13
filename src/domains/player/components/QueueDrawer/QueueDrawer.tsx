/**
 * QueueDrawer — store-connected queue drawer, mounted by the shell.
 *
 * @module domains/player/components/QueueDrawer/QueueDrawer
 */
import { QueueColumn } from '@player/components/QueueColumn'
import { usePlayerStore } from '@player/stores/use-player-store'
import { useEffect, useRef } from 'react'
import { closeQueue } from './open-queue'
import { QueueDrawerView } from './QueueDrawerView'

/** Props of {@link QueueDrawer}. */
export interface QueueDrawerProps {
  /** The page already shows the queue as a column. */
  hasColumn: boolean
}

/** Opens from the mini-player on pages without a queue column. */
export function QueueDrawer({ hasColumn }: Readonly<QueueDrawerProps>) {
  const isOpen = usePlayerStore((state) => state.ui.isQueueOpen)
  const hasItems = usePlayerStore((state) => state.queue.order.length > 0)
  const panelRef = useRef<HTMLElement>(null)
  const isShown = isOpen && !hasColumn && hasItems

  useEffect(() => {
    if (isShown) panelRef.current?.focus({ preventScroll: true })
  }, [isShown])
  if (!isShown) return null

  return (
    <QueueDrawerView panelRef={panelRef} onClose={closeQueue}>
      <QueueColumn />
    </QueueDrawerView>
  )
}
