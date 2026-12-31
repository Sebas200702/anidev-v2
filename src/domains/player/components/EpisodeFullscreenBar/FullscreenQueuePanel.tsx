/**
 * FullscreenQueuePanel — the queue as a side panel over the fullscreen picture.
 *
 * @module domains/player/components/EpisodeFullscreenBar/FullscreenQueuePanel
 * @remarks
 * The queue drawer lives outside the media layer, so it cannot show while the
 * layer is fullscreen. This panel frames the same list inside the layer, with
 * the placement of the settings: full height on the right, above the
 * controls, or a bottom sheet on an upright phone. Render it next to the
 * bars, not inside them. Escape, ✕ and a press outside dismiss it.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  FULLSCREEN_PANEL,
  FULLSCREEN_SCRIM,
  PANEL_BUTTON,
  PANEL_SURFACE,
} from '@player/components/SettingsAside/aside-classes'
import { useElementKeys } from '@player/components/QueueDrawer/use-element-keys'
import { IconX } from '@tabler/icons-react'
import { type ReactNode, useEffect, useRef } from 'react'

/** Props of {@link FullscreenQueuePanel}. */
export interface FullscreenQueuePanelProps {
  children: ReactNode
  onClose: () => void
}

/** Panel that frames the queue over the fullscreen picture. */
export function FullscreenQueuePanel({
  children,
  onClose,
}: Readonly<FullscreenQueuePanelProps>) {
  const panelRef = useRef<HTMLElement>(null)
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true })
  }, [])
  useElementKeys(panelRef, (event) => {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    onClose()
  })
  return (
    <>
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        data-queue-scrim
        onClick={onClose}
        className={`${FULLSCREEN_SCRIM} animate-scrim-in`}
      />
      <aside
        ref={panelRef}
        tabIndex={-1}
        aria-label={clientText('Queue')}
        data-player-region
        data-fullscreen-queue
        className={`${PANEL_SURFACE} ${FULLSCREEN_PANEL} animate-aside-in`}
      >
        <button
          type="button"
          aria-label={clientText('Close queue')}
          onClick={onClose}
          className={`${PANEL_BUTTON} absolute top-1 right-1 z-20 pointer-coarse:top-0.5`}
        >
          <IconX aria-hidden="true" className="size-5" />
        </button>
        <div className="scrollbar-plain [&_[data-queue-head]]:bg-surface flex-1 overflow-y-auto overscroll-contain px-3 pb-3 [&_[data-queue-head]]:sticky [&_[data-queue-head]]:top-0 [&_[data-queue-head]]:z-10 [&_[data-queue-head]]:pr-9">
          {children}
        </div>
      </aside>
    </>
  )
}
