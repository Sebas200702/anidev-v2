/**
 * MediaShell — the persistent player island, mounted once in the layout.
 *
 * @module domains/player/components/MediaShell/MediaShell
 * @remarks
 * Mounted with `client:load transition:persist="media-shell"` outside
 * `<main>`, so it survives every route change. It owns the media layer, the
 * mini-player and the runtime, and renders the docked bars, the over-video
 * overlay, the manga reader and the queue column into the slots the current
 * page's dock provides. Episode and manga surfaces load lazily (see
 * `lazy-surfaces.ts`): a page with music never fetches them.
 */
import { ChoiceDialog } from '@player/components/ChoiceDialog'
import { MiniPlayer } from '@player/components/MiniPlayer'
import { MobileBar } from '@player/components/MobileBar'
import { QueueAddHost } from '@player/components/QueueAddPicker/QueueAddHost'
import { useIsKaraokeOpen } from '@player/components/KaraokeSheet/open-karaoke'
import { useRoomSession } from '@player/services/room-session'
import { useCurrentItem, usePlayerStore } from '@player/stores/use-player-store'
import { readDockLinks } from '@player/utils/dock-links'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  KindSettings,
  QueueColumn,
  QueueDrawer,
  QueuePeek,
} from './lazy-surfaces'
import { MediaLayer } from './MediaLayer'
import { EpisodeDockPortal, EpisodePortals } from './EpisodePortals'
import {
  MangaPortals,
  MusicPortals,
  StaticDockBars,
  TrailerPortals,
} from './ShellPortals'
import { withRoomItem } from './dock-scan'
import { useDock } from './use-dock'
import { useEpisodeShortcuts } from './use-episode-shortcuts'
import { useGlobalShortcuts } from './use-global-shortcuts'
import { useIsFullscreen } from './use-fullscreen'
import { readUpcomingEpisodes } from '@player/utils/next-episode'
import { readChapterSeed } from '@player/utils/next-chapter'
import { usePauseOnHidden } from './use-pause-on-hidden'
import { useNextChapterEnqueue } from './use-next-chapter-enqueue'
import { useNextEpisodeEnqueue } from './use-next-enqueue'
import { useTrailerMetaLookup } from './use-trailer-meta'
import { useFullscreenStart } from './fullscreen-start'
import { useHasMounted } from './use-has-mounted'
import { useShellRuntime } from './use-shell-runtime'

/** The persistent shell. */
export function MediaShell() {
  const surfaceRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const mode = usePlayerStore((state) => state.ui.layerMode)
  const isQueueOpen = usePlayerStore((state) => state.ui.isQueueOpen)
  const hasMounted = useHasMounted()
  const currentItem = useCurrentItem()
  const currentKind = currentItem?.kind
  const currentUid = currentItem?.uid
  useShellRuntime(surfaceRef)
  useEpisodeShortcuts()
  useGlobalShortcuts()
  usePauseOnHidden()
  useFullscreenStart()
  useTrailerMetaLookup()
  const isRoom = useRoomSession((state) => state.room !== null)
  const dock = withRoomItem(useDock(), currentItem, isRoom)
  const isFullscreen = useIsFullscreen()
  const isKaraokeOpen = useIsKaraokeOpen()

  const [surface, setSurface] = useState<HTMLElement | null>(null)
  const [overlay, setOverlay] = useState<HTMLElement | null>(null)
  useEffect(() => {
    setSurface(surfaceRef.current)
    setOverlay(overlayRef.current)
  }, [])
  const isDocked = mode === 'docked'
  const isEpisodeDock = dock.item?.kind === 'episode' && isDocked
  const links = readDockLinks(dock.element?.dataset)
  useNextEpisodeEnqueue(
    links,
    isEpisodeDock &&
      !dock.isRoom &&
      dock.item?.uid === currentUid &&
      hasMounted,
    dock.item?.kind === 'episode' ? dock.item.payload.malId : undefined,
    readUpcomingEpisodes(dock.element?.dataset)
  )
  const upcomingRaw = dock.element?.dataset.upcoming
  // biome-ignore lint/correctness/useExhaustiveDependencies: the raw attribute is the stable key of the seed
  const seedChapters = useMemo(
    () => readChapterSeed(dock.element?.dataset, dock.item),
    [upcomingRaw, dock.item]
  )
  useNextChapterEnqueue(
    dock.item?.kind === 'manga' && !dock.isRoom
      ? dock.item.payload.mangaId
      : undefined,
    seedChapters
  )
  const portalProps = {
    dock,
    mode,
    isDocked,
    isFullscreen,
    hasMounted,
    currentKind,
    links,
    surface,
    overlay,
    overlayRef,
  }
  return (
    <>
      <MediaLayer surfaceRef={surfaceRef} overlayRef={overlayRef} />
      <MiniPlayer />
      <MobileBar />
      {isQueueOpen ? (
        <Suspense fallback={null}>
          <QueueDrawer />
        </Suspense>
      ) : null}
      <QueueAddHost />
      <ChoiceDialog />
      <StaticDockBars dock={dock} isDocked={isDocked} />
      <Suspense fallback={null}>
        <MusicPortals {...portalProps} isKaraokeOpen={isKaraokeOpen} />
        <MangaPortals {...portalProps} />
        <EpisodeDockPortal {...portalProps} />
        <EpisodePortals {...portalProps} />
        <TrailerPortals {...portalProps} />
        {hasMounted ? (
          <KindSettings
            kind={currentKind}
            target={isFullscreen ? overlayRef.current : dock.element}
          />
        ) : null}
      </Suspense>
      {/* `hasMounted`: React hydrates a portal against its container's
          markup, so the column mounts right after hydration, not during it. */}
      {dock.queue && hasMounted ? (
        <Suspense fallback={null}>
          {createPortal(<QueueColumn />, dock.queue)}
        </Suspense>
      ) : null}
      {dock.peek && hasMounted ? (
        <Suspense fallback={null}>
          {createPortal(<QueuePeek />, dock.peek)}
        </Suspense>
      ) : null}
    </>
  )
}
