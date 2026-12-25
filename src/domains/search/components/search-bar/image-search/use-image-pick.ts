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
import { sendFeedback } from './send-feedback'

/** State and `pick` action of a pick-one answer. */
export function useImagePick(token?: string) {
  const [picked, setPicked] = useState<number | null>(null)
  const [sending, setSending] = useState(false)

  const pick = async (malId: number) => {
    setSending(true)
    const isSent = await sendFeedback({ token, verdict: 'confirm', malId })
    if (isSent) setPicked(malId)
    setSending(false)
  }

  return { picked, sending, pick }
}
