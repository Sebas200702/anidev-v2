/**
 * EpisodeDockBar — store-connected docked bar of the current episode.
 *
 * @module domains/player/components/EpisodeDockBar/EpisodeDockBar
 */
import { CastButton } from '@player/components/CastButton'
import { EpisodeDockBarView } from './EpisodeDockBarView'
import { type EpisodeDockLinks, useBarModel } from './use-bar-model'

/** Props of {@link EpisodeDockBar}. */
export interface EpisodeDockBarProps {
  links?: EpisodeDockLinks
}

/** Docked control block of the current episode. */
export function EpisodeDockBar({ links }: EpisodeDockBarProps) {
  const model = useBarModel(links)
  return model ? <EpisodeDockBarView {...model} cast={<CastButton />} /> : null
}
