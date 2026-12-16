/**
 * MusicSettings — the settings aside of a music track.
 *
 * @module domains/player/components/SettingsAside/MusicSettings
 */
import { SettingsAside } from './SettingsAside'
import { buildMusicSettingsTree } from './trees/music'
import { useMusicSettings } from './use-music-settings'

export function MusicSettings({
  target,
}: Readonly<{ target: HTMLElement | null }>) {
  const tree = buildMusicSettingsTree(useMusicSettings())
  return <SettingsAside tree={tree} target={target} />
}
