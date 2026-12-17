/**
 * Results column of the image-search dialog.
 *
 * @module domains/search/components/search-bar/image-search/image-search-results
 * @remarks
 * Presentational: one prop object in, markup out. Four states, drawn like the
 * quick-search body: idle ("Start your search"), error alert, no match (plate
 * illustration + title + text) and the hits as quick-search rows, grouped by
 * franchise when the hash layer matched several anime (S19). `idle` and
 * `empty` are the shared illustrations, handed in as slots by the Astro side.
 */
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { IconAlertCircle } from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { ImageSearchCandidates } from './image-search-candidates'
import { ImageSearchFeedback } from './image-search-feedback'
import { ImageSearchFranchiseAnswer } from './image-search-franchise-answer'
import { ImageSearchSequelLine } from './image-search-franchise-lines'
import { ImageSearchResultRow } from './image-search-result-row'
import { ImageSearchSummary } from './image-search-summary'

export type ImageSearchResultsProps = {
  result: ImageSearchResult | null
  error?: string | null
  /** Illustration of the idle state. */
  idle?: ReactNode
  /** Illustration of the no-match state. */
  empty?: ReactNode
}

function Status({
  title,
  text,
  art,
}: {
  title: string
  text: string
  art?: ReactNode
}) {
  return (
    <div
      role="status"
      className="flex min-h-full flex-col items-center justify-center gap-2 px-4 py-8 text-center"
    >
      {art}
      <p className="font-heading text-on-surface text-base font-semibold">
        {title}
      </p>
      <p className="text-on-surface-muted max-w-xs text-sm">{text}</p>
    </div>
  )
}

/** Idle, error, no-match and hit states of one image search. */
export function ImageSearchResults({
  result,
  error = null,
  idle,
  empty,
}: ImageSearchResultsProps) {
  const alert = error ? (
    <div
      role="alert"
      className="border-danger/60 bg-danger/15 rounded-editorial text-on-surface mx-3 mt-3 flex items-start gap-2.5 border px-3.5 py-2.5 text-sm"
    >
      <IconAlertCircle
        aria-hidden="true"
        className="text-danger mt-0.5 size-4 shrink-0"
      />
      <span>{error}</span>
    </div>
  ) : null

  if (!result) {
    return error ? (
      alert
    ) : (
      <Status
        title="Start your search"
        text="Upload a screenshot or character art, or paste an image URL."
        art={idle}
      />
    )
  }

  const {
    candidateGroups,
    confident,
    feedbackToken,
    franchise,
    results,
    scene,
  } = result
  return (
    <div className="flex flex-col pb-3">
      {alert}
      <ImageSearchSummary result={result} />
      {franchise && !confident ? (
        <ImageSearchFranchiseAnswer
          key={feedbackToken ?? 'franchise'}
          franchise={franchise}
          token={feedbackToken}
        />
      ) : candidateGroups ? (
        <ImageSearchCandidates
          key={feedbackToken ?? 'candidates'}
          groups={candidateGroups}
          token={feedbackToken}
        />
      ) : results.length === 0 ? (
        <Status
          title="No matching anime found in catalog."
          text="Try another frame, or pick a specific search layer."
          art={empty}
        />
      ) : (
        <>
          <ul className="mt-2 flex flex-col gap-1.5 px-1">
            {results.map((card) => (
              <ImageSearchResultRow
                key={card.malId}
                card={card}
                scene={scene?.malId === card.malId ? scene : undefined}
              />
            ))}
          </ul>
          {franchise ? <ImageSearchSequelLine franchise={franchise} /> : null}
          {feedbackToken ? (
            <div className="pt-3">
              <ImageSearchFeedback key={feedbackToken} token={feedbackToken} />
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}
