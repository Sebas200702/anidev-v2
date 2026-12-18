/**
 * Franchise facts and the summarized watch order of the result page (S26).
 *
 * @module domains/search/components/image-search-page/image-search-franchise-section
 * @remarks
 * Main (TV) entries are rows with wrapping titles; movies / OVAs / ONAs sit
 * behind one native `<details>` line. The "This one" pick of S19/S25 stays
 * behind "Know which one it is?".
 */
import type { ImageSearchFranchise } from '@search/schemas/image-search-schema'
import { useState } from 'react'
import { ImageSearchGroupLabel } from '../search-bar/image-search/image-search-group-label'
import { ImageSearchEntryLine } from '../search-bar/image-search/image-search-franchise-lines'
import { ImageSearchWatchRow } from '../search-bar/image-search/image-search-watch-row'
import { useImagePick } from '../search-bar/image-search/use-image-pick'
import { summarizeWatchOrder } from './summarize-watch-order'

const LIST_ID = 'image-search-page-watch-order'

/** Entry line, summarized watch order and the optional pick. */
export function ImageSearchFranchiseSection({
  franchise,
  token,
}: {
  franchise: ImageSearchFranchise
  token?: string
}) {
  const { picked, message, sending, pick } = useImagePick(token)
  const [picking, setPicking] = useState(false)
  const { main, extras, extrasLabel } = summarizeWatchOrder(
    franchise.watchOrder
  )
  const position = new Map(franchise.watchOrder.map((e, i) => [e.malId, i + 1]))
  const canPick = token !== undefined

  const row = (entry: (typeof main)[number]) => (
    <ImageSearchWatchRow
      key={entry.malId}
      entry={entry}
      position={position.get(entry.malId) ?? 0}
      wrap
      action={
        canPick && picking ? (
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
  )

  return (
    <section aria-label="Watch order">
      <ImageSearchEntryLine franchise={franchise} />
      <ImageSearchGroupLabel
        label="Watch order"
        total={franchise.watchOrder.length}
      />
      <ol id={LIST_ID} className="flex flex-col gap-1.5 px-1">
        {main.map(row)}
      </ol>
      {extras.length > 0 && extrasLabel ? (
        <details className="group/extras mt-2 px-1">
          <summary className="plate-label focus-visible:outline-focus rounded-editorial hover:bg-surface-overlay cursor-pointer px-3 py-2 focus-visible:outline-2">
            {extrasLabel}
          </summary>
          <ol className="mt-1.5 flex flex-col gap-1.5">{extras.map(row)}</ol>
        </details>
      ) : null}
      {canPick ? (
        <button
          type="button"
          className="button-ghost mx-3 mt-2 px-3! py-1.5! text-sm"
          aria-expanded={picking}
          aria-controls={LIST_ID}
          onClick={() => setPicking((open) => !open)}
        >
          Know which one it is?
        </button>
      ) : null}
      {message ? (
        <p role="status" className="text-on-surface-muted px-3 pt-3 text-xs">
          {message}
        </p>
      ) : null}
    </section>
  )
}
