/**
 * Franchise-first answer (S25): the franchise's starting point, one fact about
 * the image and the watch order.
 *
 * @module domains/search/components/search-bar/image-search/image-search-franchise-answer
 * @remarks
 * Replaces the bare candidate list: the primary entry is the answer (the
 * normal result row), the watch order is a guide, not a question. The pick
 * ("This one") stays on every entry so the S19 pick + quorum path still works.
 */
import type { ImageSearchFranchise } from '@search/schemas/image-search-schema'
import { ImageSearchFeedback } from './image-search-feedback'
import { ImageSearchEntryLine } from './image-search-franchise-lines'
import { ImageSearchGroupLabel } from './image-search-group-label'
import { ImageSearchResultRow } from './image-search-result-row'
import { ImageSearchWatchRow } from './image-search-watch-row'
import { useImagePick } from './use-image-pick'

type Props = {
  franchise: ImageSearchFranchise
  /** `feedbackToken` of the response; absent for URL searches (no feedback). */
  token?: string
}

/** Primary row, the secondary fact, the watch order and the feedback. */
export function ImageSearchFranchiseAnswer({ franchise, token }: Props) {
  const { picked, message, sending, pick } = useImagePick(token)
  const { name, primary, watchOrder } = franchise
  return (
    <section aria-label={name}>
      <ImageSearchGroupLabel label={name} total={watchOrder.length} />
      <ul className="flex flex-col gap-1.5 px-1">
        <ImageSearchResultRow card={primary} />
      </ul>
      <ImageSearchEntryLine franchise={franchise} />
      <section aria-label="Watch order">
        <ImageSearchGroupLabel label="Watch order" total={watchOrder.length} />
        <ol className="flex flex-col gap-1.5 px-1">
          {watchOrder.map((entry, index) => (
            <ImageSearchWatchRow
              key={entry.malId}
              entry={entry}
              position={index + 1}
              action={
                token ? (
                  <button
                    type="button"
                    className="button-ghost shrink-0 px-3! py-1.5!"
                    disabled={sending || picked !== null}
                    aria-pressed={picked === entry.malId}
                    onClick={() => pick(entry.malId)}
                  >
                    {picked === entry.malId ? 'Picked' : 'This one'}
                  </button>
                ) : null
              }
            />
          ))}
        </ol>
      </section>
      {message ? (
        <p role="status" className="text-on-surface-muted px-3 pt-3 text-xs">
          {message}
        </p>
      ) : null}
      {token ? (
        <div className="pt-3">
          <ImageSearchFeedback key={token} token={token} />
        </div>
      ) : null}
    </section>
  )
}
