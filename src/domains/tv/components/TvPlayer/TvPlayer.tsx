/**
 * TvPlayer — the player island of TV mode.
 *
 * @module domains/tv/components/TvPlayer/TvPlayer
 * @remarks
 * The light counterpart of `MediaShell`: the same runtime, engines, media
 * layer and subtitles, with controls made for a remote instead of the bars,
 * the queue and the mini player. It persists from one episode page to the
 * next, and leaving those pages unmounts it, which stops the video.
 */
import { MediaLayer } from '@player/components/MediaShell/MediaLayer'
import { useHasMounted } from '@player/components/MediaShell/use-has-mounted'
import { useShellRuntime } from '@player/components/MediaShell/use-shell-runtime'
import { SubtitleOverlay } from '@player/components/SubtitleOverlay'
import { useCurrentItem } from '@player/stores/use-player-store'
import { readDockLinks } from '@player/utils/dock-links'
import { useRef } from 'react'
import { TvPlayerUi } from './TvPlayerUi'
import { useTvDock } from './use-tv-dock'

export function TvPlayer() {
  const surfaceRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  useShellRuntime(surfaceRef)
  const dock = useTvDock()
  const current = useCurrentItem()
  const hasMounted = useHasMounted()
  const { item } = dock
  const isReady =
    hasMounted && item !== null && current?.resourceId === item.resourceId
  return (
    <>
      <MediaLayer surfaceRef={surfaceRef} overlayRef={overlayRef} />
      {isReady && overlayRef.current ? (
        <SubtitleOverlay target={overlayRef.current} />
      ) : null}
      {isReady ? (
        <TvPlayerUi
          key={item.resourceId}
          item={item}
          links={readDockLinks(dock.element?.dataset)}
        />
      ) : null}
    </>
  )
}
