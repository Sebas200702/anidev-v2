/**
 * Candidate list of a multi-anime hash match, grouped by franchise (S19).
 *
 * @module domains/search/components/search-bar/image-search-candidates
 *
 * The same artwork is listed under several catalog entries, so the answer is
 * not confident: the user picks one. A pick posts a `confirm` with the chosen
 * `malId` to `POST /api/search/image/feedback` (the existing endpoint).
 */
import type { ImageSearchCandidateGroup } from '@search/schemas/image-search-schema'
import { buildCatalogHref } from '@utils/entity-route/catalog-href'
import { useId, useState } from 'react'
import { DEFAULT_FAILURE, FAILURE_MESSAGES } from './image-search-feedback'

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
    <section aria-labelledby={headingId} className="space-y-4">
      <p id={headingId} className="text-sm text-neutral-200">
        This image appears under several anime. Pick the right one.
      </p>
      {groups.map((group) => (
        <section key={group.franchise} aria-label={group.franchise}>
          <h3 className="font-label text-on-surface-subtle mb-2 text-[11px] tracking-[0.18em] uppercase">
            {group.franchise}
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {group.results.map((card) => (
              <li
                key={card.malId}
                className="bg-neutral-950 border-border-strong rounded-editorial flex items-center gap-3 border p-2.5"
              >
                <a
                  href={buildCatalogHref('anime', card.malId, card.title)}
                  className="hover:text-brand-300 focus-visible:outline-focus flex min-w-0 flex-1 items-center gap-3 focus-visible:outline-2"
                >
                  <img
                    src={card.imageUrl}
                    alt={card.altImageText || card.title}
                    className="rounded-editorial h-16 w-12 shrink-0 object-cover"
                  />
                  <span className="min-w-0">
                    <span className="line-clamp-2 block text-sm font-semibold text-neutral-50">
                      {card.title}
                    </span>
                    {card.year > 0 ? (
                      <span className="text-on-surface-subtle text-xs">
                        {card.year}
                      </span>
                    ) : null}
                  </span>
                </a>
                {token ? (
                  <button
                    type="button"
                    className="button-ghost px-3! py-1.5!"
                    disabled={sending || picked !== null}
                    aria-pressed={picked === card.malId}
                    onClick={() => pick(card.malId)}
                  >
                    {picked === card.malId ? 'Picked' : 'This one'}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {message ? (
        <p role="status" className="text-on-surface-subtle text-xs">
          {message}
        </p>
      ) : null}
    </section>
  )
}
