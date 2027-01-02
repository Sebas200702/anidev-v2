/**
 * PipStage — store-connected stage of the floating window.
 *
 * @module domains/player/components/PipStage/PipStage
 */
import { useIsPipOpen } from '@player/engines/episode/pip'
import { episodeControls } from '@player/engines/episode/session'
import { PipStageView } from './PipStageView'

/** Says the video floats, with the way back to the page. */
export function PipStage() {
  return useIsPipOpen() ? (
    <PipStageView onBack={episodeControls.togglePip} />
  ) : null
}
