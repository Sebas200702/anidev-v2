/**
 * FullscreenQueuePanel — the queue as a popover over the fullscreen picture.
 *
 * @module domains/player/components/EpisodeFullscreenBar/FullscreenQueuePanel
 * @remarks
 * The queue drawer lives outside the media layer, so it cannot show while the
 * layer is fullscreen. This panel is rendered inside the fullscreen chrome of
 * every kind (inside the layer) and frames the same queue list. Escape and the close
 * button dismiss it. Presentational: the list comes as `children`.
 */
import { IconX } from '@tabler/icons-react'
import { type KeyboardEvent, type ReactNode, useEffect, useRef } from 'react'

/** Props of {@link FullscreenQueuePanel}. */
export interface FullscreenQueuePanelProps {
  children: ReactNode
  onClose: () => void
  /**
   * `above` a bottom bar (episode, music, trailer), or `below` the manga
   * reader's top bar.
   */
  placement?: 'above' | 'below'
}

/** Popover that frames the queue above the fullscreen bar. */
export function FullscreenQueuePanel({
  children,
  onClose,
  placement = 'above',
}: Readonly<FullscreenQueuePanelProps>) {
  const panelRef = useRef<HTMLElement>(null)
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true })
  }, [])
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    onClose()
  }
  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      aria-label="Queue"
      data-fullscreen-queue
      onKeyDown={onKeyDown}
      className={`border-border-strong bg-surface-raised shadow-lift focus-visible:outline-focus rounded-editorial pointer-events-auto absolute right-4 flex max-h-[60dvh] w-[400px] max-w-[calc(100%-2rem)] flex-col border-2 focus-visible:outline-2 max-sm:right-3 ${
        placement === 'below' ? 'top-16 z-30' : 'bottom-full mb-2'
      }`}
    >
      <div className="flex justify-end px-2 pt-2">
        <button
          type="button"
          aria-label="Close queue"
          onClick={onClose}
          className="focus-visible:outline-focus rounded-editorial grid size-9 cursor-pointer place-items-center text-neutral-300 hover:bg-white/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          <IconX aria-hidden="true" className="size-5" strokeWidth={2} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-4">{children}</div>
    </aside>
  )
}
