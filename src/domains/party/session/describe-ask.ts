/**
 * Says in words what someone asks for.
 *
 * @module domains/party/session/describe-ask
 */
import type { PartyAskAbout } from '@party/schemas'
import { formatClock } from '@player/utils/format-time'
import { localizeItemName } from '@party/utils/localize-item-name'
import { clientText } from '@shared/i18n/translate/client'
import { localizeNumber } from '@shared/i18n/format/number'
import { pageLocale } from '@shared/i18n/client'

/** "skip ahead", to follow "wants to" or "You asked to". */
export const describeAsk = ({
  type,
  title,
  position = 0,
  rate = 1,
}: PartyAskAbout): string => {
  const named = title
    ? localizeItemName(title, clientText)
    : clientText('something')
  switch (type) {
    case 'enqueue':
      return clientText('add {title}', { title: named })
    case 'setCurrent':
      return clientText('put on {title}', { title: named })
    case 'remove':
      return clientText('take out {title}', { title: named })
    case 'move':
      return clientText('move {title}', { title: named })
    case 'clear':
      return clientText('clear the queue')
    case 'next':
      return clientText('skip ahead')
    case 'previous':
      return clientText('go back')
    case 'play':
      return clientText('press play')
    case 'pause':
      return clientText('pause')
    case 'seek':
      return clientText('jump to {time}', { time: formatClock(position) })
    case 'rate':
      return clientText('set the speed to {rate}×', {
        rate: localizeNumber(pageLocale(), rate ?? ''),
      })
  }
}
