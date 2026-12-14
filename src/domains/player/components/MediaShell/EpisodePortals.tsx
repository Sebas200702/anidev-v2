/**
 * Portals of the episode surfaces: dock bar, overlay, subtitles and enhance.
 *
 * @module domains/player/components/MediaShell/EpisodePortals
 */
import { createPortal } from 'react-dom'
import {
  EnhanceHost,
  EpisodeDockBar,
  EpisodeFullscreenBar,
  EpisodeOverlay,
  SubtitleOverlay,
  SubtitleStylePanel,
} from './lazy-surfaces'
import { EpisodeSettings } from '@player/components/SettingsAside'
import type { ShellPortalsProps } from './ShellPortals'

/** Dock bar, over-video overlay and fullscreen bar of episodes. */
export function EpisodePortals({
  dock,
  isDocked,
  isFullscreen,
  hasMounted,
  currentKind,
  links,
  surface,
  overlay,
  overlayRef,
}: Readonly<ShellPortalsProps>) {
  if (currentKind !== 'episode') return null
  const isEpisodeDock = dock.item?.kind === 'episode' && isDocked
  const overlayTarget = isFullscreen ? overlayRef.current : dock.element
  const hasTarget = overlayTarget && (isEpisodeDock || isFullscreen)
  return (
    <>
      {hasTarget ? (
        <EpisodeOverlay
          target={overlayTarget}
          links={links}
          isFullscreen={isFullscreen}
        />
      ) : null}
      {overlay && hasMounted ? <SubtitleOverlay target={overlay} /> : null}
      {hasTarget && hasMounted ? (
        <SubtitleStylePanel target={overlayTarget} />
      ) : null}
      {hasTarget && hasMounted ? (
        <EpisodeSettings target={overlayTarget} />
      ) : null}
      {isFullscreen && overlayRef.current ? (
        <EpisodeFullscreenBar target={overlayRef.current} links={links} />
      ) : null}
      {surface && hasMounted ? (
        <EnhanceHost surface={surface} overlay={overlayRef.current} />
      ) : null}
    </>
  )
}

/** The docked episode bar; kind-agnostic, as it was in the shell. */
export function EpisodeDockPortal({
  dock,
  isDocked,
  links,
}: Readonly<Pick<ShellPortalsProps, 'dock' | 'isDocked' | 'links'>>) {
  const isEpisodeDock = dock.item?.kind === 'episode' && isDocked
  return dock.bar && isEpisodeDock
    ? createPortal(<EpisodeDockBar links={links} />, dock.bar)
    : null
}
