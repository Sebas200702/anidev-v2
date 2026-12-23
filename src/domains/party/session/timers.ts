/**
 * What runs while a room is on.
 *
 * @module domains/party/session/timers
 */
import { callParty } from './api'
import { countWaiting } from './asks'
import { syncClock } from './clock'
import { startLineUp } from './line-up'
import { startSayingReady } from './say-ready'
import { startSyncLoop } from './sync-loop'

const HEARTBEAT_MS = 25_000
const CLOCK_MS = 5 * 60_000

const every = (ms: number, run: () => unknown) => {
  const timer = setInterval(run, ms)
  return () => clearInterval(timer)
}

/** Says the page is closing, so nobody waits for a heartbeat that never comes. */
const sayGoodbye = (code: string) => {
  const onHide = () =>
    void navigator.sendBeacon?.(`/api/party-rooms/${code}/away`)
  window.addEventListener('pagehide', onHide)
  return () => window.removeEventListener('pagehide', onHide)
}

/** Starts everything; returns how to stop each thing. */
export const startTimers = (code: string): (() => void)[] => [
  startSyncLoop(),
  countWaiting(),
  startLineUp(),
  startSayingReady(),
  sayGoodbye(code),
  every(HEARTBEAT_MS, () => callParty('POST', `/${code}/heartbeat`)),
  every(CLOCK_MS, syncClock),
]
