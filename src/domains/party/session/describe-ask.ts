/**
 * Says in words what someone asks for.
 *
 * @module domains/party/session/describe-ask
 */
import type { PartyAskAbout } from '@party/schemas'
import { formatClock } from '@player/utils/format-time'

/** "skip ahead", to follow "wants to" or "You asked to". */
export const describeAsk = ({
  type,
  title = 'something',
  count = 1,
  position = 0,
  rate = 1,
}: PartyAskAbout): string => {
  switch (type) {
    case 'enqueue':
      return count > 1 ? `add ${count} things` : `add ${title}`
    case 'setCurrent':
      return `put on ${title}`
    case 'remove':
      return `take out ${title}`
    case 'move':
      return `move ${title}`
    case 'clear':
      return 'clear the queue'
    case 'next':
      return 'skip ahead'
    case 'previous':
      return 'go back'
    case 'play':
      return 'press play'
    case 'pause':
      return 'pause'
    case 'seek':
      return `jump to ${formatClock(position)}`
    case 'rate':
      return `set the speed to ${rate}×`
  }
}
