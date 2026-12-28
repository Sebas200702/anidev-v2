/**
 * A cast that could not start, told by the toaster.
 *
 * @module domains/player/cast/controller/failure
 */
import { clientText } from '@shared/i18n/translate/client'
import { dismissToast, toast } from '@components/toaster'
import type { CastBackendId, CastEvent, CastState } from '@player/cast/types'

const TOAST_ID = 'cast-failed'

/** A backend that threw, and what it had reported before. */
export type FailedBackend = [
  CastBackendId,
  CastState['availability'][CastBackendId],
]

export const clearCastFailure = (): void => dismissToast(TOAST_ID)

/** A backend that threw is written off; Retry gives it its chance back. */
export const reportCastFailure = (
  failed: readonly FailedBackend[],
  send: (event: CastEvent) => void,
  retry: () => unknown
): void => {
  toast({
    id: TOAST_ID,
    kind: 'error',
    title: clientText('Could not connect to the TV'),
    action: {
      label: clientText('Retry'),
      run() {
        for (const [backend, value] of failed)
          send({ type: 'availability', backend, value })
        return retry()
      },
    },
  })
}
