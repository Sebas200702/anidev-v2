/**
 * The pieces of "Noa wants to add Killing Magic".
 *
 * @module domains/party/services/ask/about
 */
import type { PartyAskAbout, PartyCommand } from '@party/schemas'
import type { QueueState } from '@party/utils/apply-queue'

export const aboutCommand = (
  command: PartyCommand,
  queue: QueueState
): PartyAskAbout => {
  const { type } = command
  switch (type) {
    case 'enqueue': {
      const { items, position } = command.payload
      if (position === 'now')
        return { type: 'setCurrent', title: items[0]?.title }
      return { type, title: items[0]?.title, count: items.length }
    }
    case 'setCurrent':
    case 'remove':
    case 'move':
      return { type, title: queue.items[command.payload.uid ?? '']?.title }
    case 'seek':
      return { type, position: command.payload.position }
    case 'rate':
      return { type, rate: command.payload.rate }
    default:
      return { type }
  }
}
