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

import { callParty } from './api'
import { askToLeave } from './ask-leave'
import { syncClock } from './clock'
import { feedEvent } from './feed'
import { forgetRoom, rememberRoom } from './memory'
import { createPlayerRoom } from './player-room'
import { NO_SESSION, partySessionStore } from './store'
import { openStream } from './stream'
import {
  askToSwitch,
  type Departure,
  type JoinAnswer,
  settleDeparture,
  stayPut,
} from './switch-room'
import { startTimers } from './timers'
import type { PartyEnding, RoomGlance } from './types'

const RETRY_MS = 3000

let stops: (() => void)[] = []

/** Gives the player back; keeps why it ended on screen. */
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

/** Reads how the room is; ends the session when it is over for them. */
const checkSeat = async (code: string): Promise<RoomGlance | null> => {
  const { status, data } = await callParty<RoomGlance>('GET', `/${code}`)
  if (!isCurrent(code)) return null
  if (status === 404 || data?.isActive === false) finish('idle')
  else if (data?.viewer.isRemoved) finish('removed')
  return data
}

/** The server refused the stream: closed, removed, or just a bad moment. */
const investigate = async (code: string) => {
  const data = await checkSeat(code)
  if (!isCurrent(code)) return
  if (data?.viewer.role === null) {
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
    onLive() {
      const { connection } = partySessionStore.getState()
      partySessionStore.setState({ connection: 'live' })
      // The clock may have moved while away.
      if (connection === 'reconnecting') void syncClock()
    },
    onDropped() {
      partySessionStore.setState({ connection: 'reconnecting' })
      // A stream cut on purpose says so now, not after a few retries.
      void checkSeat(code)
    },
    onRefused() {
      partySessionStore.setState({ connection: 'reconnecting' })
      void investigate(code)
    },
  })
  stops.push(close)
}

/**
 * Enters `code` and lets the room drive the player, asking before another room
 * is left. A refusal (wrong password, closed room) changes nothing.
 *
 * @param departure - What they already answered, when asked earlier
 */
export const joinParty = async (
  code: string,
  password?: string,
  departure?: Departure
): Promise<JoinAnswer> => {
  if (isCurrent(code)) return { isOk: true, status: 200, data: null }
  const decided = departure ?? (await askToSwitch())
  if (!decided) return stayPut()
  await ensureSession()
  const answer = await callParty<{ userId: string }>(
    'POST',
    `/${code}/join`,
    password ? { password } : {}
  )
  if (!answer.isOk || isCurrent(code)) return answer
  if (!(await settleDeparture(decided))) return stayPut()
  if (partySessionStore.getState().code) leaveParty()
  partySessionStore.setState({
    ...NO_SESSION,
    code,
    // The server's word: what the browser remembers may be missing or old.
    userId: answer.data?.userId ?? null,
    connection: 'connecting',
  })
  rememberRoom(code)
  enterRoom({
    ...createPlayerRoom(code),
    leave: (anchor) => askToLeave(leaveParty, anchor),
  })
  stops = startTimers(code)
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
