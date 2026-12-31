/**
 * Fills a new room with what its host was already playing.
 *
 * @module domains/party/session/start
 */
import { toast } from '@components/toaster'
import type { MediaItem } from '@player/types'
import { sendCommand } from './commands'
import { joinParty } from './runtime'
import { partySessionStore } from './store'
import type { Departure } from './switch-room'
import { toPartyItem } from '@party/utils/to-party-item'
import { clientText } from '@shared/i18n/translate/client'

interface Carried {
  items: readonly MediaItem[]
  position: number
}

/** The first item of an empty room starts on its own. */
const bring = async (code: string, carried: Carried): Promise<void> => {
  const { items, position } = carried
  const { isOk } = await sendCommand({
    type: 'enqueue',
    payload: { items: items.map(toPartyItem) },
  })
  if (!isOk) {
    const retry = () => {
      if (partySessionStore.getState().code === code)
        return bring(code, carried)
    }
    toast({
      id: 'party-queue',
      kind: 'error',
      title: clientText('Your queue did not come along'),
      action: { label: clientText('Retry'), run: retry },
    })
    return
  }
  if (items[0]?.kind !== 'manga' && position > 1)
    await sendCommand({ type: 'seek', payload: { position } })
}

/** Enters `code` and lines up `items`, the first one at `position`. */
export const startParty = async (
  code: string,
  carried: Carried,
  departure?: Departure
): Promise<void> => {
  const { isOk } = await joinParty(code, undefined, departure)
  if (!isOk || carried.items.length === 0) return
  await bring(code, carried)
}
