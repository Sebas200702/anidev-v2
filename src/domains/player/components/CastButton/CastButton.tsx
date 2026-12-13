/**
 * CastButton — store-connected cast icon.
 *
 * @module domains/player/components/CastButton/CastButton
 */
import { castController } from '@player/cast/controller'
import { useCastDevice, useCastPhase } from '@player/cast/state'
import { useCurrentItem } from '@player/stores/use-player-store'
import { useEffect } from 'react'
import { CastButtonView } from './CastButtonView'

const press = () => void castController.toggle()

/** Starts or stops casting the current item. */
export function CastButton() {
  const phase = useCastPhase()
  const device = useCastDevice()
  const uid = useCurrentItem()?.uid
  // Look for targets again whenever the playing item changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `uid` is the trigger
  useEffect(() => castController.refresh(), [uid])
  return <CastButtonView phase={phase} device={device} onPress={press} />
}
