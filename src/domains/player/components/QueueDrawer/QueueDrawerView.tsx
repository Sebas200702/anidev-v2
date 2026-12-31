/**
 * QueueDrawerView — frame of the queue on pages without a dock, presentational.
 *
 * @module domains/player/components/QueueDrawer/QueueDrawerView
 * @remarks
 * Non-modal 360 px panel on the right (z-40, under modals) from `md`; a
 * bottom sheet below it (a right column when the phone lies on its side). It only frames its children: the list is the same
 * queue component the side column uses. The container that mounts it closes
 * it on Escape (`useElementKeys` on `panelRef`).
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconX } from '@tabler/icons-react'
import type { ReactNode, Ref } from 'react'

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
  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      aria-label={clientText('Queue')}
      data-queue-drawer
      className="border-border-strong bg-surface-raised shadow-lift focus-visible:outline-focus fixed inset-x-0 bottom-0 z-40 flex h-[70dvh] flex-col border-t-2 focus-visible:outline-2 md:inset-x-auto md:top-16 md:right-0 md:h-auto md:w-90 md:border-t-0 md:border-l-2 max-md:landscape:top-0 max-md:landscape:left-auto max-md:landscape:h-auto max-md:landscape:w-85 max-md:landscape:border-t-0 max-md:landscape:border-l-2"
    >
      <div className="absolute top-1.5 right-2 z-20">
        <button
          type="button"
          aria-label={clientText('Close queue')}
          onClick={onClose}
          className="focus-visible:outline-focus tap-target rounded-editorial hover:bg-veil/10 grid size-9 cursor-pointer place-items-center text-neutral-300 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          <IconX aria-hidden="true" className="size-5" strokeWidth={2} />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-3 pb-3 [&_[data-queue-head]]:pr-10">
        {children}
      </div>
    </aside>
  )
}
