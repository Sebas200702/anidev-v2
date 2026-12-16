/**
 * MangaDockBar — store-connected docked manga bar.
 *
 * @module domains/player/components/MangaDockBar/MangaDockBar
 */
import { CastButton } from '@player/components/CastButton'
import { MangaDockBarView } from './MangaDockBarView'
import { useMangaBarProps } from './use-bar-props'

/** Docked control block of the current manga chapter. */
export function MangaDockBar() {
  const props = useMangaBarProps()
  if (!props) return null
  return <MangaDockBarView {...props} cast={<CastButton />} />
}
