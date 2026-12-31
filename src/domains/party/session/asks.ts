/**
 * Asking the room for something, and answering others.
 *
 * @module domains/party/session/asks
 */
import { toast } from '@components/toaster'
import type { PartyCommand } from '@party/schemas'
import { updateRoom } from '@player/services/room-session'
import { callParty } from './api'
import type { PartyCommandBody } from './commands'
import type { AskData } from './event-types'
import { describeAsk } from './describe-ask'
import { dropLater } from './notices'
import { can, nameOf } from './selectors'
import { partySessionStore } from './store'
import { clientText } from '@shared/i18n/translate/client'

/** As long as the server keeps an ask. */
const ASK_MS = 60_000

/** Asking twice for these before an answer would say the same thing. */
const REPEATABLE = new Set<PartyCommand['type']>(['enqueue', 'remove', 'move'])

/** Tells the player how many people wait, for the pages outside the room. */
export const countWaiting = (): (() => void) =>
  partySessionStore.subscribe(({ asks }, previous) => {
    if (asks !== previous.asks) updateRoom({ waiting: asks.length })
  })

const fail = (title: string, retry?: () => unknown) =>
  toast({
    id: 'party-ask',
    kind: 'error',
    title,
    action: retry && { label: clientText('Retry'), run: retry },
  })

/** Sends `body` to whoever may do it. */
export const askRoom = async (
  body: PartyCommandBody,
  { isQuiet = false } = {}
): Promise<'asked' | 'failed'> => {
  const { code, revision, asked } = partySessionStore.getState()
  if (!code) return 'failed'
  const isWaiting = asked.some(({ type }) => type === body.type)
  if (isWaiting && !REPEATABLE.has(body.type)) return 'asked'
  const answer = await callParty('POST', `/${code}/asks`, {
    ...body,
    id: crypto.randomUUID(),
    baseRevision: revision,
  })
  if (answer.isOk) return 'asked'
  if (isQuiet) return 'failed'
  if (answer.status === 429)
    fail(clientText('Too many asks at once. Wait a moment.'))
  else {
    const retry = () => {
      if (partySessionStore.getState().code === code) return askRoom(body)
    }
    // A position asked for a while ago is no longer the one meant.
    fail(
      clientText('That could not be asked'),
      body.type === 'seek' ? undefined : retry
    )
  }
  return 'failed'
}

/** Says yes or no to somebody's ask. */
export const answerAsk = async (
  id: string,
  isAccepted: boolean
): Promise<void> => {
  const { code } = partySessionStore.getState()
  forget(id)
  const answer = await callParty('POST', `/${code}/asks/${id}`, { isAccepted })
  if (!answer.isOk && isAccepted) fail(clientText('Too late for that one.'))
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
  const by = state.members.find(({ userId }) => userId === data.answeredBy)
  toast({
    id: 'party-answer',
    kind: 'info',
    title:
      data.outcome === 'late'
        ? clientText('Too late: the room moved on.')
        : `${nameOf(state, data.answeredBy)} ${clientText(ANSWERS[data.outcome])}`,
    image: by?.avatar ?? undefined,
  })
}
