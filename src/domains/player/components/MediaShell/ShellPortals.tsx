/**
 * Portals of the persistent shell, one component per media kind.
 *
 * @module domains/player/components/MediaShell/ShellPortals
 * @remarks
 * Each portal keeps the condition the shell used while it was inline. The
 * non-lazy dock bars render outside the shell's `Suspense` so a lazy surface
 * that is still loading never hides them.
 */
import { AudioDockBar } from '@player/components/AudioDockBar'
import { MusicVideoSurface } from '@player/components/MusicVideoSurface'
import { useMusicSession } from '@player/engines/audio/session'
import { TrailerDockBar } from '@player/components/TrailerDockBar'
import { TrailerLinkPanel } from '@player/components/TrailerLinkPanel'
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import type { DockLinks } from '@player/utils/dock-links'
import type { RefObject } from 'react'
import { createPortal } from 'react-dom'
import {
  KaraokeSheet,
  LyricsStage,
  MangaDockBar,
  MangaMiniPage,
  MangaReader,
  MusicFullscreenBar,
  TrailerFullscreenBar,
} from './lazy-surfaces'
import { ChapterArtwork } from '@player/components/MangaReader/ChapterArtwork'
import type { DockRefs } from './use-dock'

/** What every portal reads from the shell. */
export interface ShellPortalsProps {
  dock: DockRefs
  mode: string
  isDocked: boolean
  isFullscreen: boolean
  hasMounted: boolean
  currentKind: string | undefined
  links: DockLinks
  /** Media surface element, once mounted. */
  surface: HTMLElement | null
  /** Over-video overlay element, once mounted. */
  overlay: HTMLElement | null
  overlayRef: RefObject<HTMLDivElement | null>
}

/** Docked bars that are not lazy: audio and trailer. */
export function StaticDockBars({
  dock,
  isDocked,
}: Readonly<Pick<ShellPortalsProps, 'dock' | 'isDocked'>>) {
  const { bar, queue, item } = dock
  if (!bar || !isDocked) return null
  if (item?.kind === 'music') return createPortal(<AudioDockBar />, bar)
  if (item?.kind !== 'trailer') return null
  return createPortal(
    <div className="flex flex-col gap-6">
      <TrailerDockBar />
      {queue ? <TrailerLinkPanel /> : null}
    </div>,
    bar
  )
}

/** Lyrics, fullscreen bar and karaoke sheet of the current track. */
export function MusicPortals({
  isDocked,
  isFullscreen,
  hasMounted,
  currentKind,
  overlayRef,
  isKaraokeOpen,
}: Readonly<
  Pick<
    ShellPortalsProps,
    'isDocked' | 'isFullscreen' | 'hasMounted' | 'currentKind' | 'overlayRef'
  > & { isKaraokeOpen: boolean }
>) {
  const target = overlayRef.current
  const isVideo = useMusicSession((state) => state.mode === 'video')
  if (currentKind !== 'music') return null
  return (
    <>
      {target && (isDocked || isFullscreen) && isVideo ? (
        <MusicVideoSurface target={target} isFullscreen={isFullscreen} />
      ) : null}
      {target && (isDocked || isFullscreen)
        ? createPortal(
            <LyricsStage
              isFullscreen={isFullscreen}
              onExitFullscreen={isFullscreen ? toggleFullscreen : undefined}
            />,
            target
          )
        : null}
      {isFullscreen && target ? <MusicFullscreenBar target={target} /> : null}
      {isKaraokeOpen && hasMounted ? <KaraokeSheet /> : null}
    </>
  )
}

/** Dock bar, reader and mini page of manga. */
export function MangaPortals({
  dock,
  mode,
  isDocked,
  hasMounted,
  currentKind,
  surface,
}: Readonly<
  Pick<
    ShellPortalsProps,
    'dock' | 'mode' | 'isDocked' | 'hasMounted' | 'currentKind' | 'surface'
  >
>) {
  const isMangaCurrent = currentKind === 'manga' && hasMounted
  return (
    <>
      {dock.bar && dock.item?.kind === 'manga' && isDocked
        ? createPortal(<MangaDockBar />, dock.bar)
        : null}
      {surface && isMangaCurrent && isDocked
        ? createPortal(<MangaReader />, surface)
        : null}
      {surface && isMangaCurrent && mode === 'mini'
        ? createPortal(<MangaMiniPage />, surface)
        : null}
      {dock.artwork && isMangaCurrent && isDocked
        ? createPortal(<ChapterArtwork />, dock.artwork)
        : null}
    </>
  )
}

/** Fullscreen bar of trailers. */
export function TrailerPortals({
  isFullscreen,
  currentKind,
  overlayRef,
}: Readonly<
  Pick<ShellPortalsProps, 'isFullscreen' | 'currentKind' | 'overlayRef'>
>) {
  const target = overlayRef.current
  return isFullscreen && target && currentKind === 'trailer' ? (
    <TrailerFullscreenBar target={target} />
  ) : null
}
