/**
 * MediaShell — the persistent player island, mounted once in the layout.
 *
 * @module domains/player/components/MediaShell/MediaShell
 * @remarks
 * Mounted with `client:idle transition:persist="media-shell"` outside
 * `<main>`, so it survives every route change. It owns the media layer, the
 * mini-player and the runtime, and renders the docked bars, the over-video
 * overlay and the queue column into the slots the current page's dock
 * provides. Episode surfaces load lazily: a page with music never fetches
 * them.
 */
import { AudioDockBar } from '@player/components/AudioDockBar'
import { MiniPlayer } from '@player/components/MiniPlayer'
import { QueueColumn } from '@player/components/QueueColumn'
import { useCurrentItem, usePlayerStore } from '@player/stores/use-player-store'
import { readDockLinks } from '@player/utils/dock-links'
import { lazy, Suspense, useRef } from 'react'
import { createPortal } from 'react-dom'
import { MediaLayer } from './MediaLayer'
import { useDock } from './use-dock'
import { useEpisodeShortcuts } from './use-episode-shortcuts'
import { useIsFullscreen } from './use-fullscreen'
import { useShellRuntime } from './use-shell-runtime'

const EpisodeDockBar = lazy(() =>
  import('@player/components/EpisodeDockBar').then((m) => ({
    default: m.EpisodeDockBar,
  }))
)
const EpisodeOverlay = lazy(() =>
  import('@player/components/EpisodeOverlay').then((m) => ({
    default: m.EpisodeOverlay,
  }))
)
const EpisodeFullscreenBar = lazy(() =>
  import('@player/components/EpisodeFullscreenBar').then((m) => ({
    default: m.EpisodeFullscreenBar,
  }))
)

/** The persistent shell. */
export function MediaShell() {
  const surfaceRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const mode = usePlayerStore((state) => state.ui.layerMode)
  const currentKind = useCurrentItem()?.kind
  useShellRuntime(surfaceRef)
  useEpisodeShortcuts()
  const dock = useDock()
  const isFullscreen = useIsFullscreen()

  const isMusicDock = dock.item?.kind === 'music'
  const isEpisodeDock = dock.item?.kind === 'episode' && mode === 'docked'
  const links = readDockLinks(dock.element?.dataset)
  const overlayTarget = isFullscreen ? overlayRef.current : dock.element
  return (
    <>
      <MediaLayer surfaceRef={surfaceRef} overlayRef={overlayRef} />
      <MiniPlayer />
      {dock.bar && isMusicDock && mode === 'docked'
        ? createPortal(<AudioDockBar />, dock.bar)
        : null}
      <Suspense fallback={null}>
        {dock.bar && isEpisodeDock
          ? createPortal(<EpisodeDockBar links={links} />, dock.bar)
          : null}
        {overlayTarget &&
        (isEpisodeDock || isFullscreen) &&
        currentKind === 'episode' ? (
          <EpisodeOverlay
            target={overlayTarget}
            links={links}
            isFullscreen={isFullscreen}
          />
        ) : null}
        {isFullscreen && overlayRef.current && currentKind === 'episode' ? (
          <EpisodeFullscreenBar target={overlayRef.current} links={links} />
        ) : null}
      </Suspense>
      {dock.queue ? createPortal(<QueueColumn />, dock.queue) : null}
    </>
  )
}
