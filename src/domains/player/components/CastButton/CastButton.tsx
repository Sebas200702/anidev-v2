/**
 * CastButton — store-connected cast icon.
 *
 * @module domains/player/components/CastButton/CastButton
 */
import { castController } from '@player/cast/controller'
import { useCastDevice, useCastPhase } from '@player/cast/state'
import { CastButtonView } from './CastButtonView'

const press = () => void castController.toggle()

/** Starts or stops casting the current item. */
export function CastButton() {
  const phase = useCastPhase()
  const device = useCastDevice()
  // No refresh here: the cast engine decorator refreshes after every load and
  // on destroy. Refreshing between loads finds no target and wipes availability.
  return <CastButtonView phase={phase} device={device} onPress={press} />
}
