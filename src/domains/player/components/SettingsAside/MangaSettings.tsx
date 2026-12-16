/**
 * MangaSettings — the settings aside of a manga chapter.
 *
 * @module domains/player/components/SettingsAside/MangaSettings
 */
import { SettingsAside } from './SettingsAside'
import { buildMangaSettingsTree } from './trees/manga'
import { useMangaSettings } from './use-manga-settings'

export function MangaSettings({
  target,
}: Readonly<{ target: HTMLElement | null }>) {
  const input = useMangaSettings()
  if (!input) return null
  return <SettingsAside tree={buildMangaSettingsTree(input)} target={target} />
}
