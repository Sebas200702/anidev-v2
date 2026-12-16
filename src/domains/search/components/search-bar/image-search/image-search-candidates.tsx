/**
 * Candidate list of a multi-anime hash match, grouped by franchise (S19).
 *
 * @module domains/search/components/search-bar/image-search/image-search-candidates
 *
 * The same artwork is listed under several catalog entries, so the answer is
 * not confident: the user picks one. A pick posts a `confirm` with the chosen
 * `malId` to `POST /api/search/image/feedback` (the existing endpoint).
 * Groups render like the quick-search catalog sections.
 */
import type { ImageSearchCandidateGroup } from '@search/schemas/image-search-schema'
import { useId, useState } from 'react'
import { DEFAULT_FAILURE, FAILURE_MESSAGES } from './constants'
import { ImageSearchGroupLabel } from './image-search-group-label'
import { ImageSearchResultRow } from './image-search-result-row'

type Props = {
  groups: ImageSearchCandidateGroup[]
  /** `feedbackToken` of the response; absent for URL searches (no picking). */
  token?: string
}

/** Franchise groups of candidate anime with a "This one" pick button. */
export function ImageSearchCandidates({ groups, token }: Props) {
  const headingId = useId()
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

  return (
    <section aria-labelledby={headingId}>
      <p id={headingId} className="text-on-surface-muted px-3 pt-1 text-sm">
        This image appears under several anime. Pick the right one.
      </p>
      {groups.map((group) => (
        <section key={group.franchise} aria-label={group.franchise}>
          <ImageSearchGroupLabel
            label={group.franchise}
            total={group.results.length}
          />
          <ul className="flex flex-col gap-1.5">
            {group.results.map((card) => (
              <ImageSearchResultRow
                key={card.malId}
                card={card}
                action={
                  token ? (
                    <button
                      type="button"
                      className="button-ghost shrink-0 px-3! py-1.5!"
                      disabled={sending || picked !== null}
                      aria-pressed={picked === card.malId}
                      onClick={() => pick(card.malId)}
                    >
                      {picked === card.malId ? 'Picked' : 'This one'}
                    </button>
                  ) : null
                }
              />
            ))}
          </ul>
        </section>
      ))}
      {message ? (
        <p role="status" className="text-on-surface-muted px-3 pt-3 text-xs">
          {message}
        </p>
      ) : null}
    </section>
  )
}
