/**
 * The pieces of "Noa wants to add Killing Magic".
 *
 * @module domains/party/services/ask/about
 */
import type { PartyAskAbout, PartyCommand } from '@party/schemas'
import type { QueueState } from '@party/utils/apply-queue'
import { nameItem, nameItems } from '@party/utils/name-item'

export const aboutCommand = (
  command: PartyCommand,
  queue: QueueState
): PartyAskAbout => {
  const { type } = command
  switch (type) {
    case 'enqueue': {
      const { items, position } = command.payload
      if (position === 'now')
        return { type: 'setCurrent', title: nameItems(items.slice(0, 1)) }
      return { type, title: nameItems(items) }
    }
    case 'setCurrent':
    case 'remove':
    case 'move': {
      const item = queue.items[command.payload.uid ?? '']
      return { type, title: item && nameItem(item) }
    }
    case 'seek':
      return { type, position: command.payload.position }
    case 'rate':
      return { type, rate: command.payload.rate }
    default:
      return { type }
  }
}
