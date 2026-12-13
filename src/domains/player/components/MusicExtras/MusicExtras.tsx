/**
 * MusicExtras — store-connected sleep and A–B loop tickets, chips and markers.
 *
 * @module domains/player/components/MusicExtras/MusicExtras
 */
import {
  musicExtrasControls,
  useMusicExtras,
} from '@player/services/music-extras'
import { usePlaybackDuration } from '@player/stores/use-player-store'
import { isLoopActive } from '@player/utils/ab-loop'
import { formatClock } from '@player/utils/format-time'
import {
  formatSleepRemaining,
  getSleepLabel,
  SLEEP_WARNING_MS,
} from '@player/utils/sleep-timer'
import { LoopMarkers } from './LoopMarkers'
import { MusicExtrasChips } from './MusicExtrasChips'
import { MusicExtrasTickets } from './MusicExtrasTickets'

/** Tickets and chips, to sit in the bar's ticket row. */
export function MusicExtras() {
  const sleep = useMusicExtras((state) => state.sleep)
  const status = useMusicExtras((state) => state.sleepStatus)
  const loop = useMusicExtras((state) => state.loop)
  const remainingMs = status?.remainingMs
  const sleepLabel =
    sleep?.kind === 'time' && remainingMs !== undefined
      ? formatSleepRemaining(remainingMs)
      : getSleepLabel(sleep, 0)
  const isWarning =
    sleep?.kind === 'time' &&
    remainingMs !== undefined &&
    remainingMs <= SLEEP_WARNING_MS
  let loopStep: 'off' | 'a' | 'on' = 'off'
  if (isLoopActive(loop)) loopStep = 'on'
  else if (loop.a !== undefined) loopStep = 'a'
  const loopEnd = loop.b === undefined ? '' : ` – B ${formatClock(loop.b)}`
  const loopText =
    loop.a === undefined ? undefined : `A ${formatClock(loop.a)}${loopEnd}`
  return (
    <>
      <MusicExtrasTickets
        sleep={sleep}
        sleepLabel={sleepLabel}
        loopStep={loopStep}
        onSleep={musicExtrasControls.setSleep}
        onCancelSleep={musicExtrasControls.cancelSleep}
        onMarkLoop={musicExtrasControls.markLoop}
      />
      <MusicExtrasChips
        sleepText={sleep ? `Sleep ${sleepLabel}` : undefined}
        loopText={loopText}
        warningSeconds={
          isWarning ? Math.ceil((remainingMs ?? 0) / 1000) : undefined
        }
        onCancelSleep={musicExtrasControls.cancelSleep}
        onClearLoop={musicExtrasControls.clearLoop}
      />
    </>
  )
}

/** Loop markers for the timeline's overlay slot. */
export function MusicLoopMarkers() {
  const loop = useMusicExtras((state) => state.loop)
  const duration = usePlaybackDuration()
  return <LoopMarkers a={loop.a} b={loop.b} duration={duration} />
}
