/**
 * Pick of one catalog entry as the answer of an image search (S19, S25).
 *
 * @module domains/search/components/search-bar/image-search/use-image-pick
 * @remarks
 * Posts a `confirm` with the chosen `malId` to
 * `POST /api/search/image/feedback`, the same call for the candidate list
 * and the franchise watch order.
 */
import { useState } from 'react'
import { DEFAULT_FAILURE, FAILURE_MESSAGES } from './constants'

/** State and `pick` action of a pick-one answer. */
export function useImagePick(token?: string) {
  const [picked, setPicked] = useState<number | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const pick = async (malId: number) => {
    setSending(true)
    setMessage(null)
    try {
      const response = await fetch('/api/search/image/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, verdict: 'confirm', malId }),
      })
      if (response.ok) setPicked(malId)
      setMessage(
        response.ok
          ? 'Thanks, saved your pick.'
          : (FAILURE_MESSAGES[response.status] ?? DEFAULT_FAILURE)
      )
    } catch {
      setMessage(DEFAULT_FAILURE)
    } finally {
      setSending(false)
    }
  }

  return { picked, message, sending, pick }
}
