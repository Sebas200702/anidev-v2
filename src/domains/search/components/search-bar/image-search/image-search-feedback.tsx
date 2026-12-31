/**
 * Confirm / reject buttons under the top result of an image search (S14).
 *
 * @module domains/search/components/search-bar/image-search/image-search-feedback
 *
 * Posts the response's `feedbackToken` to `POST /api/search/image/feedback`.
 * Keyed by the token in the modal, so a new search starts from a clean state.
 */
import { clientText } from '@shared/i18n/translate/client'
import { useState } from 'react'
import { sendFeedback } from './send-feedback'

type Verdict = 'confirm' | 'reject'

/** Two small buttons ("Correct" / "Not this anime"), then a lasting note. */
export function ImageSearchFeedback({ token }: { token: string }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle')

  const send = async (verdict: Verdict) => {
    setStatus('sending')
    const isSent = await sendFeedback({ token, verdict })
    setStatus(isSent ? 'done' : 'idle')
  }

  return (
    <div className="text-on-surface-muted flex flex-wrap items-center gap-2 px-3 text-xs">
      {status === 'done' ? (
        <span>{clientText('Feedback sent.')}</span>
      ) : (
        <>
          <button
            type="button"
            className="button-ghost px-3! py-1.5!"
            disabled={status === 'sending'}
            onClick={() => send('confirm')}
          >
            {clientText('Correct')}
          </button>
          <button
            type="button"
            className="button-ghost px-3! py-1.5!"
            disabled={status === 'sending'}
            onClick={() => send('reject')}
          >
            {clientText('Not this anime')}
          </button>
        </>
      )}
    </div>
  )
}
