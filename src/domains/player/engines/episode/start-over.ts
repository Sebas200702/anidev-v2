/**
 * The way back from "Start over".
 *
 * @module domains/player/engines/episode/start-over
 */
import { clientText } from '@shared/i18n/translate/client'
import { toast } from '@components/toaster'
import { formatClock } from '@player/utils/format-time'
import type { EpisodeContext } from './context'

/** Says it started over; Undo returns to `seconds` of the same episode. */
export const offerWayBack = (ctx: EpisodeContext, seconds: number): void => {
  const { item } = ctx
  toast({
    id: 'start-over',
    kind: 'success',
    title: clientText('Started from the beginning'),
    detail: clientText('You were at {time}', { time: formatClock(seconds) }),
    action: {
      label: clientText('Undo'),
      run() {
        if (ctx.item !== item || ctx.controller?.signal.aborted) {
          toast({
            id: 'start-over',
            kind: 'error',
            title: clientText('Could not go back'),
          })
          return
        }
        ctx.video.currentTime = seconds
      },
    },
  })
}
