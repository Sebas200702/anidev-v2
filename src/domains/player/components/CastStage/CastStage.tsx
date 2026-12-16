/**
 * CastStage — store-connected cast scrim over the media layer.
 *
 * @module domains/player/components/CastStage/CastStage
 */
import { castController } from '@player/cast/controller'
import { useCastLabel, useIsCasting } from '@player/cast/state'
import { CastStageView } from './CastStageView'

const stop = () => castController.stop()

/** Replaces the picture with the destination while a TV plays the media. */
export function CastStage() {
  const label = useCastLabel()
  const isCasting = useIsCasting()
  return isCasting && label ? (
    <CastStageView label={label} onStop={stop} />
  ) : null
}
