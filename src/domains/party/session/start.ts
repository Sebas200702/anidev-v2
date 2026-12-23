/**
 * Fills a new room with what its host was already playing.
 *
 * @module domains/party/session/start
 */
import type { MediaItem } from '@player/types'
import { sendCommand } from './commands'
import { joinParty } from './runtime'
import { toPartyItem } from '@party/utils/to-party-item'

/** Enters `code` and lines up `items`, the first one at `position`. */
export const startParty = async (
  code: string,
  { items, position }: { items: readonly MediaItem[]; position: number }
): Promise<void> => {
  const { isOk } = await joinParty(code)
  if (!isOk || items.length === 0) return
  // The first item of an empty room starts on its own.
  await sendCommand({
    type: 'enqueue',
    payload: { items: items.map(toPartyItem) },
  })
  if (items[0].kind !== 'manga' && position > 1)
    await sendCommand({ type: 'seek', payload: { position } })
}
