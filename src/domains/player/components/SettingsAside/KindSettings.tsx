/**
 * KindSettings — mounts the settings aside of the current item's kind.
 *
 * @module domains/player/components/SettingsAside/KindSettings
 * @remarks The target is the dock frame, or the fullscreen overlay; when
 * there is none (the player left the page) an open aside closes, so what
 * it paused resumes.
 */
import {
  closeSettings,
  settingsAsideStore,
} from '@player/services/settings-aside'
import { useEffect } from 'react'
import { EpisodeSettings } from './EpisodeSettings'
import { SettingsAside } from './SettingsAside'
import { buildMangaSettingsTree } from './trees/manga'
import { buildMusicSettingsTree } from './trees/music'
import { buildTrailerSettingsTree } from './trees/trailer'
import { useMangaSettings } from './use-manga-settings'
import { useMusicSettings } from './use-music-settings'
import { useTrailerSettings } from './use-trailer-settings'

function MusicSettings({ target }: Readonly<{ target: HTMLElement | null }>) {
  const tree = buildMusicSettingsTree(useMusicSettings())
  return <SettingsAside tree={tree} target={target} />
}

function TrailerSettings({ target }: Readonly<{ target: HTMLElement | null }>) {
  const tree = buildTrailerSettingsTree(useTrailerSettings())
  return <SettingsAside tree={tree} target={target} />
}

function MangaSettings({ target }: Readonly<{ target: HTMLElement | null }>) {
  const input = useMangaSettings()
  if (!input) return null
  return <SettingsAside tree={buildMangaSettingsTree(input)} target={target} />
}

export interface KindSettingsProps {
  kind: string | undefined
  target: HTMLElement | null
}

export function KindSettings({ kind, target }: Readonly<KindSettingsProps>) {
  useEffect(() => {
    if (!target && settingsAsideStore.getState().isOpen) closeSettings()
  }, [target])
  // A new kind brings a new tree: an aside left open would show stale rows.
  // biome-ignore lint/correctness/useExhaustiveDependencies: closes per kind
  useEffect(() => () => closeSettings(), [kind])
  if (kind === 'episode') return <EpisodeSettings target={target} />
  if (kind === 'music') return <MusicSettings target={target} />
  if (kind === 'trailer') return <TrailerSettings target={target} />
  if (kind === 'manga') return <MangaSettings target={target} />
  return null
}
