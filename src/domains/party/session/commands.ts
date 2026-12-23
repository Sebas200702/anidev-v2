/**
 * Sends this person's actions to the room.
 *
 * @module domains/party/session/commands
 * @remarks
 * One at a time, so two quick presses arrive in order. The server refuses a
 * command built on an old revision and says the current one: it is resent on
 * top of it, except a skip whose item somebody else already skipped.
 */
import type { PartyCommand } from '@party/schemas'
import type { PartyPermission } from '@party/types'
import { callParty, type PartyAnswer } from './api'
import { partySessionStore } from './store'

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never

/** A command without what the sender adds. */
export type PartyCommandBody = DistributiveOmit<
  PartyCommand,
  'id' | 'baseRevision' | 'actorId' | 'issuedAt'
>

const MAX_TRIES = 6
const BUSY_WAIT_MS = 250
const EVENT_WAIT_MS = 1500

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Waits until the stream delivered `revision`, or gives up. */
const waitForRevision = (revision: number): Promise<void> =>
  new Promise((resolve) => {
    if (partySessionStore.getState().revision >= revision) return resolve()
    const finish = () => {
      clearTimeout(timer)
      stop()
      resolve()
    }
    const timer = setTimeout(finish, EVENT_WAIT_MS)
    const stop = partySessionStore.subscribe((state) => {
      if (state.revision >= revision) finish()
    })
  })

const isStaleSkip = (body: PartyCommandBody, uidBefore?: string | null) =>
  (body.type === 'next' || body.type === 'previous') &&
  partySessionStore.getState().playback?.uid !== uidBefore

const post = async (
  code: string,
  body: PartyCommandBody
): Promise<PartyAnswer> => {
  const id = crypto.randomUUID()
  const uidBefore = partySessionStore.getState().playback?.uid
  let { revision } = partySessionStore.getState()
  let answer: PartyAnswer = { isOk: false, status: 0, data: null }
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    answer = await callParty('POST', `/${code}/commands`, {
      ...body,
      id,
      baseRevision: revision,
    })
    if (answer.code === 'PARTY_COMMAND_IN_PROGRESS') {
      await wait(BUSY_WAIT_MS)
    } else if (answer.code === 'PARTY_STALE_REVISION') {
      revision = Number(answer.details?.currentRevision ?? revision)
      await waitForRevision(revision)
      if (isStaleSkip(body, uidBefore)) return answer
    } else return answer
  }
  return answer
}

let last: Promise<unknown> = Promise.resolve()

/** Queues `body` behind the commands still on their way. */
export const sendCommand = (body: PartyCommandBody): Promise<PartyAnswer> => {
  const { code } = partySessionStore.getState()
  if (!code) return Promise.resolve({ isOk: false, status: 0, data: null })
  const run = last.then(async () => {
    const answer = await post(code, body)
    const missing = answer.details?.permission as PartyPermission | undefined
    // The host changed something a moment ago and this press came late.
    if (answer.status === 403 && missing)
      partySessionStore.setState({ denied: missing })
    return answer
  })
  last = run
  return run
}
