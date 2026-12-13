/**
 * QueueDrawerView — frame of the queue on pages without a dock, presentational.
 *
 * @module domains/player/components/QueueDrawer/QueueDrawerView
 * @remarks
 * Non-modal 400 px panel on the right (z-40, under modals) from `md`; a
 * bottom sheet below it. It only frames its children: the list is the same
 * queue component the side column uses. Escape closes it.
 */
import { IconX } from '@tabler/icons-react'
import type { KeyboardEvent, ReactNode, Ref } from 'react'

/** Props of {@link QueueDrawerView}. */
export interface QueueDrawerViewProps {
  children: ReactNode
  onClose: () => void
  panelRef?: Ref<HTMLElement>
}

/** Drawer (desktop) or bottom sheet (mobile) around the queue. */
export function QueueDrawerView({
  children,
  onClose,
  panelRef,
}: Readonly<QueueDrawerViewProps>) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose()
  }
  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      aria-label="Queue"
      data-queue-drawer
      onKeyDown={onKeyDown}
      className="border-border-strong bg-surface-raised shadow-lift focus-visible:outline-focus fixed inset-x-0 bottom-0 z-40 flex h-[70dvh] flex-col border-t-2 focus-visible:outline-2 md:inset-x-auto md:top-16 md:right-0 md:h-auto md:w-[400px] md:border-t-0 md:border-l-2"
    >
      <div className="flex justify-end px-3 pt-2">
        <button
          type="button"
          aria-label="Close queue"
          onClick={onClose}
          className="focus-visible:outline-focus tap-target grid size-9 cursor-pointer place-items-center rounded-editorial text-neutral-300 hover:bg-white/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          <IconX aria-hidden="true" className="size-5" strokeWidth={2} />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-4 pb-4">{children}</div>
    </aside>
  )
}
