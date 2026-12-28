/**
 * Tells the server which playback page was opened, instead of showing it.
 *
 * @module domains/party/session/open-page
 */
import { toast } from '@components/toaster'
import type { PartyPermission } from '@party/types'
import { parsePlayerPage } from '@party/utils/parse-player-page'
import { callParty, type PartyAnswer } from './api'
import { forgetRoom } from './memory'
import { sayLinedUp } from './picks'
import { markSent, wasJustSent } from './recent'
import { settleQueue } from './settle-queue'
import { partySessionStore } from './store'
import { clientText } from '@shared/i18n/translate/client'

/**
 * Where the person goes: the room, nowhere (they changed their mind), or the
 * page they wanted, because there is no room any more or it plays nothing.
 */
export type OpenedPage = 'room' | 'stay' | 'page'

interface Opened {
  outcome: 'playing' | 'queued' | 'asked' | 'blocked'
  permission?: PartyPermission
}

const GONE = new Set(['PARTY_ROOM_NOT_FOUND', 'PARTY_ROOM_CLOSED'])

const post = (code: string, path: string, isReplacing: boolean) =>
  callParty<Opened>('POST', `/${code}/open`, {
    path,
    ...(isReplacing && { isReplacing }),
  })

/** Sends it; whoever lost their seat while away sits down again first. */
const send = async (
  code: string,
  path: string,
  isReplacing: boolean
): Promise<PartyAnswer<Opened>> => {
  const answer = await post(code, path, isReplacing)
  if (answer.status !== 403) return answer
  const { isOk } = await callParty('POST', `/${code}/join`, {})
  return isOk ? post(code, path, isReplacing) : answer
}

const explain = ({ outcome, permission }: Opened): void => {
  if (outcome === 'blocked')
    partySessionStore.setState({ denied: permission ?? null })
  else if (outcome === 'queued') sayLinedUp()
}

/** Puts what `path` plays on in the room `code`. */
export const openPage = async (
  code: string,
  path: string
): Promise<OpenedPage> => {
  const page = parsePlayerPage(path)
  if (!page) return 'page'
  if (wasJustSent(page.resourceId)) return 'room'
  const isReplacing = await settleQueue(page.resourceId)
  if (isReplacing === null) return 'stay'
  markSent(page.resourceId)
  const answer = await send(code, path, isReplacing)
  if (answer.data) explain(answer.data)
  else if (answer.status === 403 || GONE.has(answer.code ?? '')) {
    if (partySessionStore.getState().code !== code) forgetRoom()
    return 'page'
  } else if (answer.code === 'PARTY_NOTHING_TO_PLAY') return 'page'
  else
    toast({
      id: 'party-manage',
      kind: 'error',
      title: clientText('That did not go through'),
      action: { label: clientText('Retry'), run: () => openPage(code, path) },
    })
  return 'room'
}
