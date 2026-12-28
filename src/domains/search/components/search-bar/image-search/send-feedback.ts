/**
 * One verdict on an image search, told in a toast.
 *
 * @module domains/search/components/search-bar/image-search/send-feedback
 */
import { clientText } from '@shared/i18n/translate/client'
import { toast } from '@components/toaster'
import { DEFAULT_FAILURE, FAILURE_MESSAGES } from './constants'

type Feedback = {
  token?: string
  verdict: 'confirm' | 'reject'
  malId?: number
}

const ID = 'image-feedback'

/** @returns Whether it was taken */
export const sendFeedback = async (feedback: Feedback): Promise<boolean> => {
  let title = DEFAULT_FAILURE
  try {
    const response = await fetch('/api/search/image/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(feedback),
    })
    if (response.ok) {
      toast({
        id: ID,
        kind: 'success',
        title: clientText('Thanks for the feedback'),
      })
      return true
    }
    title = FAILURE_MESSAGES[response.status] ?? DEFAULT_FAILURE
  } catch {
    // Offline: the default failure.
  }
  toast({ id: ID, kind: 'error', title: clientText(title) })
  return false
}
