/**
 * TrailerSettings — the settings aside of a trailer.
 *
 * @module domains/player/components/SettingsAside/TrailerSettings
 */
import { SettingsAside } from './SettingsAside'
import { buildTrailerSettingsTree } from './trees/trailer'
import { useTrailerSettings } from './use-trailer-settings'

export function TrailerSettings({
  target,
}: Readonly<{ target: HTMLElement | null }>) {
  const tree = buildTrailerSettingsTree(useTrailerSettings())
  return <SettingsAside tree={tree} target={target} />
}
