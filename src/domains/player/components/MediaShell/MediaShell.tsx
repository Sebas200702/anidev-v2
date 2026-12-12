/**
 * MediaShell — the persistent player island, mounted once in the layout.
 *
 * @module domains/player/components/MediaShell/MediaShell
 * @remarks
 * Mounted with `client:idle transition:persist="media-shell"` outside
 * `<main>`, so it survives every route change. It owns the media layer, the
 * mini-player and the runtime, and renders the docked bar and the queue
 * column into the slots the current page's dock provides.
 */
import { AudioDockBar } from '@player/components/AudioDockBar'
import { MiniPlayer } from '@player/components/MiniPlayer'
import { MobileBar } from '@player/components/MobileBar'
import { QueueColumn } from '@player/components/QueueColumn'
import { TrailerDockBar } from '@player/components/TrailerDockBar'
import { TrailerLinkPanel } from '@player/components/TrailerLinkPanel'
import { QueueDrawer } from '@player/components/QueueDrawer'
import { usePlayerStore } from '@player/stores/use-player-store'
import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { MediaLayer } from './MediaLayer'
import { useDock } from './use-dock'
import { useShellRuntime } from './use-shell-runtime'

/** The persistent shell. */
export function MediaShell() {
  const surfaceRef = useRef<HTMLDivElement>(null)
  const mode = usePlayerStore((state) => state.ui.layerMode)
  useShellRuntime(surfaceRef)
  const dock = useDock()

  const isMusicDock = dock.item?.kind === 'music'
  const isTrailerDock = dock.item?.kind === 'trailer'
  return (
    <>
      <MediaLayer surfaceRef={surfaceRef} />
      <MiniPlayer />
      <MobileBar />
      <QueueDrawer hasColumn={dock.queue !== null} />
      {dock.bar && isMusicDock && mode === 'docked'
        ? createPortal(<AudioDockBar />, dock.bar)
        : null}
      {dock.bar && isTrailerDock && mode === 'docked'
        ? createPortal(
            <div className="flex flex-col gap-6">
              <TrailerDockBar />
              <TrailerLinkPanel />
            </div>,
            dock.bar
          )
        : null}
      {dock.queue ? createPortal(<QueueColumn />, dock.queue) : null}
    </>
  )
}
