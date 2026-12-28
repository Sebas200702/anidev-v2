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
import { clientText } from '@shared/i18n/translate/client'
import type { ImageSearchCandidateGroup } from '@search/schemas/image-search-schema'
import { useId } from 'react'
import { ImageSearchGroupLabel } from './image-search-group-label'
import { ImageSearchResultRow } from './image-search-result-row'
import { useImagePick } from './use-image-pick'

type Props = {
  groups: ImageSearchCandidateGroup[]
  /** `feedbackToken` of the response; absent for URL searches (no picking). */
  token?: string
}

/** Franchise groups of candidate anime with a "This one" pick button. */
export function ImageSearchCandidates({ groups, token }: Props) {
  const headingId = useId()
  const { picked, sending, pick } = useImagePick(token)

  return (
    <section aria-labelledby={headingId}>
      <p id={headingId} className="text-on-surface-muted px-3 pt-1 text-sm">
        {clientText(
          'This image appears under several anime. Pick the right one.'
        )}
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
                      {picked === card.malId
                        ? clientText('Picked')
                        : clientText('This one')}
                    </button>
                  ) : null
                }
              />
            ))}
          </ul>
        </section>
      ))}
    </section>
  )
}
