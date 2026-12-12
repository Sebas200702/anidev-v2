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
import { QueueDrawer } from '@player/components/QueueDrawer'
import { TrailerDockBar } from '@player/components/TrailerDockBar'
import { TrailerLinkPanel } from '@player/components/TrailerLinkPanel'
import { useCurrentItem, usePlayerStore } from '@player/stores/use-player-store'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MediaLayer } from './MediaLayer'
import { useDock } from './use-dock'
import { useHasMounted } from './use-has-mounted'
import { useShellRuntime } from './use-shell-runtime'

// The reader (and the manga source) load only when a chapter is shown.
const MangaDockBar = lazy(async () => ({
  default: (await import('@player/components/MangaDockBar')).MangaDockBar,
}))
const MangaReader = lazy(async () => ({
  default: (await import('@player/components/MangaReader')).MangaReader,
}))
const MangaMiniPage = lazy(async () => ({
  default: (await import('@player/components/MangaReader')).MangaMiniPage,
}))

/** The persistent shell. */
export function MediaShell() {
  const surfaceRef = useRef<HTMLDivElement>(null)
  const mode = usePlayerStore((state) => state.ui.layerMode)
  const hasMounted = useHasMounted()
  useShellRuntime(surfaceRef)
  const dock = useDock()

  const [surface, setSurface] = useState<HTMLElement | null>(null)
  useEffect(() => setSurface(surfaceRef.current), [])
  const isMusicDock = dock.item?.kind === 'music'
  const isTrailerDock = dock.item?.kind === 'trailer'
  const isMangaDock = dock.item?.kind === 'manga'
  const current = useCurrentItem()
  const isMangaCurrent = current?.kind === 'manga' && hasMounted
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
      {dock.bar && isMangaDock && mode === 'docked'
        ? createPortal(
            <Suspense fallback={null}>
              <MangaDockBar />
            </Suspense>,
            dock.bar
          )
        : null}
      {surface && isMangaCurrent && mode === 'docked'
        ? createPortal(
            <Suspense fallback={null}>
              <MangaReader />
            </Suspense>,
            surface
          )
        : null}
      {surface && isMangaCurrent && mode === 'mini'
        ? createPortal(
            <Suspense fallback={null}>
              <MangaMiniPage />
            </Suspense>,
            surface
          )
        : null}
      {dock.queue ? createPortal(<QueueColumn />, dock.queue) : null}
    </>
  )
}
