/**
 * Asking the room for something, and answering others.
 *
 * @module domains/party/session/asks
 */
import type { PartyCommand } from '@party/schemas'
import { updateRoom } from '@player/services/room-session'
import { callParty } from './api'
import type { PartyCommandBody } from './commands'
import type { AskData } from './event-types'
import { describeAsk } from './describe-ask'
import { dropLater, tell } from './notices'
import { can, nameOf } from './selectors'
import { partySessionStore } from './store'

/** As long as the server keeps an ask. */
const ASK_MS = 60_000

/** Asking twice for these before an answer would say the same thing. */
const REPEATABLE: readonly PartyCommand['type'][] = [
  'enqueue',
  'remove',
  'move',
]

/** Tells the player how many people wait, for the pages outside the room. */
export const countWaiting = (): (() => void) =>
  partySessionStore.subscribe(({ asks }, previous) => {
    if (asks !== previous.asks) updateRoom({ waiting: asks.length })
  })

/** Sends `body` to whoever may do it. */
export const askRoom = async (body: PartyCommandBody): Promise<void> => {
  const { code, revision, asked } = partySessionStore.getState()
  if (!code) return
  const isWaiting = asked.some(({ type }) => type === body.type)
  if (isWaiting && !REPEATABLE.includes(body.type)) return
  const answer = await callParty('POST', `/${code}/asks`, {
    ...body,
    id: crypto.randomUUID(),
    baseRevision: revision,
  })
  if (answer.status === 429) tell('Too many asks at once. Wait a moment.')
  else if (!answer.isOk) tell('That could not be asked. Try again.')
}

/** Says yes or no to somebody's ask. */
export const answerAsk = async (
  id: string,
  isAccepted: boolean
): Promise<void> => {
  const { code } = partySessionStore.getState()
  forget(id)
  const answer = await callParty('POST', `/${code}/asks/${id}`, { isAccepted })
  if (!answer.isOk && isAccepted) tell('Too late for that one.')
}

const forget = (id: string) =>
  partySessionStore.setState(({ asks, asked }) => ({
    asks: asks.filter((ask) => ask.id !== id),
    asked: asked.filter((ask) => ask.id !== id),
  }))

const ANSWERS = {
  accepted: 'said yes',
  declined: 'said not now',
} as const

const receive = ({ ask }: Extract<AskData, { action: 'new' }>) => {
  const state = partySessionStore.getState()
  const { id, userId, permissions, about } = ask
  const what = describeAsk(about)
  if (userId === state.userId) {
    const mine = { id, type: about.type, what, permissions }
    partySessionStore.setState({ asked: [...state.asked, mine] })
    dropLater('asked', id, ASK_MS)
  } else if (permissions.every((permission) => can(state, permission))) {
    partySessionStore.setState({
      asks: [...state.asks, { id, userId, permissions, what }],
    })
    dropLater('asks', id, ASK_MS)
  }
}

/** Takes an `ask` event into the room state. */
export const feedAsk = (data: AskData): void => {
  if (data.action === 'new') {
    receive(data)
    return
  }
  const state = partySessionStore.getState()
  const isMine = state.asked.some(({ id }) => id === data.id)
  forget(data.id)
  if (!isMine) return
  tell(
    data.outcome === 'late'
      ? 'Too late: the room moved on.'
      : `${nameOf(state, data.answeredBy)} ${ANSWERS[data.outcome]}`,
    data.answeredBy
  )
}
