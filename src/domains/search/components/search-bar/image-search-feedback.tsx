/**
 * Confirm / reject buttons under the top result of an image search (S14).
 *
 * @module domains/search/components/search-bar/image-search-feedback
 *
 * Posts the response's `feedbackToken` to `POST /api/search/image/feedback`.
 * Keyed by the token in the modal, so a new search starts from a clean state.
 */
import { useState } from 'react'

type Verdict = 'confirm' | 'reject'
type FeedbackState = {
  status: 'idle' | 'sending' | 'done'
  message: string | null
}

export const FAILURE_MESSAGES: Record<number, string> = {
  401: 'Sign in to send feedback.',
  404: 'This result expired. Search again to send feedback.',
}
export const DEFAULT_FAILURE = 'Could not send feedback. Please try again.'

/** Two small buttons ("Correct" / "Not this anime") and a status line. */
export function ImageSearchFeedback({ token }: { token: string }) {
  const [state, setState] = useState<FeedbackState>({
    status: 'idle',
    message: null,
  })

  const send = async (verdict: Verdict) => {
    setState({ status: 'sending', message: null })
    try {
      const response = await fetch('/api/search/image/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, verdict }),
      })
      setState(
        response.ok
          ? { status: 'done', message: 'Thanks for the feedback.' }
          : {
              status: 'idle',
              message: FAILURE_MESSAGES[response.status] ?? DEFAULT_FAILURE,
            }
      )
    } catch {
      setState({ status: 'idle', message: DEFAULT_FAILURE })
    }
  }

  return (
    <div className="text-on-surface-subtle flex flex-wrap items-center gap-2 text-xs">
      {state.status === 'done' ? null : (
        <>
          <button
            type="button"
            className="button-ghost px-3! py-1.5!"
            disabled={state.status === 'sending'}
            onClick={() => send('confirm')}
          >
            Correct
          </button>
          <button
            type="button"
            className="button-ghost px-3! py-1.5!"
            disabled={state.status === 'sending'}
            onClick={() => send('reject')}
          >
            Not this anime
          </button>
        </>
      )}
      {state.message ? <span role="status">{state.message}</span> : null}
    </div>
  )
}
