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
import { startSayingVersion } from './say-version'
import { partySessionStore } from './store'
import { startSyncLoop } from './sync-loop'

/** The open stream says who is here; this only proves the page is alive. */
const CONFIRM_MS = 4 * 60_000
/** Without a stream the seat has to be kept by hand. */
const UNPLUGGED_MS = 25_000
const CLOCK_MS = 15 * 60_000

const every = (ms: number, run: () => unknown) => {
  const timer = setInterval(run, ms)
  return () => clearInterval(timer)
}

/** Keeps the seat with as few requests as possible. */
const keepSeat = (code: string) => {
  let saidAt = Date.now()
  return every(UNPLUGGED_MS, () => {
    const isLive = partySessionStore.getState().connection === 'live'
    if (isLive && Date.now() - saidAt < CONFIRM_MS) return
    saidAt = Date.now()
    return callParty('POST', `/${code}/heartbeat`)
  })
}

/** Says the page is closing, so nobody waits for a heartbeat that never comes. */
const sayGoodbye = (code: string) => {
  const onHide = () => {
    navigator.sendBeacon?.(`/api/party-rooms/${code}/away`)
  }
  window.addEventListener('pagehide', onHide)
  return () => window.removeEventListener('pagehide', onHide)
}

/** Starts everything; returns how to stop each thing. */
export const startTimers = (code: string): (() => void)[] => [
  startSyncLoop(),
  countWaiting(),
  startLineUp(),
  startSayingReady(),
  startSayingVersion(),
  sayGoodbye(code),
  keepSeat(code),
  every(CLOCK_MS, syncClock),
]
