/**
 * EpisodeDockBar — store-connected docked bar of the current episode.
 *
 * @module domains/player/components/EpisodeDockBar/EpisodeDockBar
 */
import { CastButton } from '@player/components/CastButton'
import { useSettingsAside } from '@player/services/settings-aside'
import { EpisodeDockBarView } from './EpisodeDockBarView'
import { type EpisodeDockLinks, useBarModel } from './use-bar-model'

/** Props of {@link EpisodeDockBar}. */
export interface EpisodeDockBarProps {
  links?: EpisodeDockLinks
}

/** Docked control block of the current episode. */
export function EpisodeDockBar({ links }: EpisodeDockBarProps) {
  const model = useBarModel(links)
  const isSettingsOpen = useSettingsAside((state) => state.isOpen)
  return model ? (
    <EpisodeDockBarView
      {...model}
      cast={<CastButton />}
      isSettingsOpen={isSettingsOpen}
    />
  ) : null
}
