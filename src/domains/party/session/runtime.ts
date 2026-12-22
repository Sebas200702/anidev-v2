/**
 * Enters and leaves a room.
 *
 * @module domains/party/session/runtime
 * @remarks
 * One room per tab. It lives outside any page, so it goes on while the person
 * browses the site, and comes back after a reload (see `memory.ts`).
 */
import { enterRoom, leaveRoom } from '@player/services/room-session'
import { ensureSession } from '@utils/ensure-session'
import { readCachedShell } from '@utils/client-session/storage'
import { roomControls, roomTransport } from './actions'
import { callParty, type PartyAnswer } from './api'
import { syncClock } from './clock'
import { reportEnded } from './ended'
import { feedEvent } from './feed'
import { forgetRoom, rememberRoom } from './memory'
import { NO_SESSION, partySessionStore } from './store'
import { openStream } from './stream'
import { startSyncLoop } from './sync-loop'
import type { PartyEnding } from './types'

const HEARTBEAT_MS = 25_000
const CLOCK_MS = 5 * 60_000
const RETRY_MS = 3000

interface RoomGlance {
  isActive: boolean
  viewer: { role: string | null; isRemoved: boolean }
}

let stops: (() => void)[] = []

const every = (ms: number, run: () => unknown) => {
  const timer = setInterval(run, ms)
  return () => clearInterval(timer)
}

/** Stops everything and gives the player back; keeps why it ended on screen. */
const finish = (ending: PartyEnding) => {
  for (const stop of stops) stop()
  stops = []
  forgetRoom()
  leaveRoom()
  partySessionStore.setState((state) => ({
    ...NO_SESSION,
    name: state.name,
    userId: state.userId,
    ending,
  }))
}

const isCurrent = (code: string) => partySessionStore.getState().code === code

/** The server refused the stream: closed, removed, or just a bad moment. */
const investigate = async (code: string) => {
  const { status, data } = await callParty<RoomGlance>('GET', `/${code}`)
  if (!isCurrent(code)) return
  if (status === 404 || data?.isActive === false) return finish('idle')
  if (data?.viewer.isRemoved) return finish('removed')
  if (data && data.viewer.role === null) {
    // Away for so long that the seat was given up: sit down again.
    const { isOk } = await callParty('POST', `/${code}/join`, {})
    if (!isCurrent(code)) return
    if (!isOk) return finish('left')
  }
  const timer = setTimeout(() => connect(code), RETRY_MS)
  stops.push(() => clearTimeout(timer))
}

const connect = (code: string) => {
  if (!isCurrent(code)) return
  const close = openStream(code, {
    onEvent(event) {
      feedEvent(event)
      const { ending } = partySessionStore.getState()
      if (ending) finish(ending)
    },
    onLive: () => partySessionStore.setState({ connection: 'live' }),
    onDropped: () => partySessionStore.setState({ connection: 'reconnecting' }),
    onRefused() {
      partySessionStore.setState({ connection: 'reconnecting' })
      void investigate(code)
    },
  })
  stops.push(close)
}

/**
 * Enters `code` and lets the room drive the player.
 *
 * @returns The answer of the server: a wrong password or a closed room leave
 * everything as it was.
 */
export const joinParty = async (
  code: string,
  password?: string
): Promise<PartyAnswer> => {
  if (isCurrent(code)) return { isOk: true, status: 200, data: null }
  await ensureSession()
  const answer = await callParty(
    'POST',
    `/${code}/join`,
    password ? { password } : {}
  )
  if (!answer.isOk || isCurrent(code)) return answer
  if (partySessionStore.getState().code) leaveParty()
  partySessionStore.setState({
    ...NO_SESSION,
    code,
    userId: readCachedShell()?.user.id ?? null,
    connection: 'connecting',
  })
  rememberRoom(code)
  enterRoom({
    href: `/party/${code}`,
    controls: roomControls,
    transport: roomTransport,
    onItemEnded: reportEnded,
  })
  stops = [
    startSyncLoop(),
    every(HEARTBEAT_MS, () => callParty('POST', `/${code}/heartbeat`)),
    every(CLOCK_MS, syncClock),
  ]
  // The first position already needs the server's clock.
  await syncClock()
  connect(code)
  return answer
}

/** Leaves the room; the person's own queue comes back, paused. */
export const leaveParty = (): void => {
  const { code } = partySessionStore.getState()
  if (!code) return
  void callParty('POST', `/${code}/leave`, undefined, true)
  finish('left')
  partySessionStore.setState({ ending: null, name: '' })
}

/** Puts away the cards about oneself. */
export const closeStageCards = (): void =>
  partySessionStore.setState({ denied: null, isNewHost: false })

/** Forgets why the last room ended. */
export const dismissEnding = (): void =>
  partySessionStore.setState({ ending: null })
