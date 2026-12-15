/**
 * KindSettings — mounts the settings aside of the current item's kind.
 *
 * @module domains/player/components/SettingsAside/KindSettings
 * @remarks The target is the dock frame, or the fullscreen overlay; when
 * there is none (the player left the page) an open aside closes. Each kind's
 * tree loads on its own chunk the first time the aside opens for that kind,
 * so a page never downloads the settings of a kind it does not show, nor any
 * settings before the gear is pressed.
 */
import {
  closeSettings,
  settingsAsideStore,
  useSettingsAside,
} from '@player/services/settings-aside'
import { lazy, Suspense, useEffect, useState } from 'react'

const BY_KIND = {
  episode: lazy(() =>
    import('./EpisodeSettings').then((m) => ({ default: m.EpisodeSettings }))
  ),
  music: lazy(() =>
    import('./MusicSettings').then((m) => ({ default: m.MusicSettings }))
  ),
  trailer: lazy(() =>
    import('./TrailerSettings').then((m) => ({ default: m.TrailerSettings }))
  ),
  manga: lazy(() =>
    import('./MangaSettings').then((m) => ({ default: m.MangaSettings }))
  ),
}

const isKnownKind = (kind?: string): kind is keyof typeof BY_KIND =>
  kind !== undefined && kind in BY_KIND

export interface KindSettingsProps {
  kind: string | undefined
  target: HTMLElement | null
}

export function KindSettings({ kind, target }: Readonly<KindSettingsProps>) {
  const isOpen = useSettingsAside((state) => state.isOpen)
  // Latched per kind: once opened, the aside stays mounted so it can animate out.
  const [openedKind, setOpenedKind] = useState<string>()
  useEffect(() => {
    if (isOpen) setOpenedKind(kind)
  }, [isOpen, kind])
  useEffect(() => {
    if (!target && settingsAsideStore.getState().isOpen) closeSettings()
  }, [target])
  // A new kind brings a new tree: an aside left open would show stale rows.
  // biome-ignore lint/correctness/useExhaustiveDependencies: closes per kind
  useEffect(() => () => closeSettings(), [kind])
  if (!isKnownKind(kind) || (openedKind !== kind && !isOpen)) return null
  const Settings = BY_KIND[kind]
  return (
    <Suspense fallback={null}>
      <Settings target={target} />
    </Suspense>
  )
}
