/**
 * TvPlayer — the player island of TV mode.
 *
 * @module domains/tv/components/TvPlayer/TvPlayer
 * @remarks
 * The light counterpart of `MediaShell`: the same runtime, engines, media
 * layer and subtitles, with controls made for a remote instead of the bars,
 * the queue and the mini player. Episodes, chapters and songs each have their
 * own controls. It persists from one of their pages to the next, and leaving those pages unmounts it, which stops the video.
 */
import { MediaLayer } from '@player/components/MediaShell/MediaLayer'
import { useHasMounted } from '@player/components/MediaShell/use-has-mounted'
import { useShellRuntime } from '@player/components/MediaShell/use-shell-runtime'
import { SubtitleOverlay } from '@player/components/SubtitleOverlay'
import { useCurrentItem } from '@player/stores/use-player-store'
import { readDockLinks } from '@player/utils/dock-links'
import { lazy, Suspense, useRef } from 'react'
import { TvPlayerUi } from './TvPlayerUi'
import { useTvDock } from './use-tv-dock'

/* Loaded by the pages that need them: most visits only watch an episode. */
const TvReader = lazy(() =>
  import('@tv/components/TvReader').then(({ TvReader }) => ({
    default: TvReader,
  }))
)
const TvMusic = lazy(() =>
  import('@tv/components/TvMusic').then(({ TvMusic }) => ({
    default: TvMusic,
  }))
)
const TvTrailer = lazy(() =>
  import('@tv/components/TvTrailer').then(({ TvTrailer }) => ({
    default: TvTrailer,
  }))
)
export function TvPlayer() {
  const surfaceRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  useShellRuntime(surfaceRef)
  const current = useCurrentItem()
  const dock = useTvDock()
  const hasMounted = useHasMounted()
  const { item } = dock
  const isReady =
    hasMounted && item !== null && current?.resourceId === item.resourceId
  return (
    <>
      <MediaLayer surfaceRef={surfaceRef} overlayRef={overlayRef} />
      {isReady && item.kind === 'episode' && overlayRef.current ? (
        <SubtitleOverlay target={overlayRef.current} />
      ) : null}
      {isReady && item.kind === 'episode' ? (
        <TvPlayerUi
          key={item.resourceId}
          item={item}
          links={readDockLinks(dock.element?.dataset)}
        />
      ) : null}
      <Suspense fallback={null}>
        {isReady && item.kind === 'manga' && surfaceRef.current ? (
          <TvReader
            key={item.resourceId}
            item={item}
            surface={surfaceRef.current}
          />
        ) : null}
        {isReady && item.kind === 'music' ? (
          <TvMusic
            key={item.resourceId}
            item={item}
            overlay={overlayRef.current}
            artistHref={dock.element?.dataset.artistHref}
            animeHref={dock.element?.dataset.animeHref}
          />
        ) : null}
        {isReady && item.kind === 'trailer' ? (
          <TvTrailer key={item.resourceId} item={item} />
        ) : null}
      </Suspense>
    </>
  )
}
