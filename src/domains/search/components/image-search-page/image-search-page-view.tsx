/**
 * Result page of an image search (S26): the answer first, the whole page a
 * drop target for the next search.
 *
 * @module domains/search/components/image-search-page/image-search-page-view
 * @remarks
 * Presentational island: the page route (T32) reads the cached result by `id`
 * and passes it down; `null` means it expired. Layout: a main column with the
 * answer, the summarized watch order and the quieter other matches, and a
 * side column with the uploader.
 */
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { IconPhotoUp } from '@tabler/icons-react'
import { ImageSearchCandidates } from '../search-bar/image-search/image-search-candidates'
import { ImageSearchFeedback } from '../search-bar/image-search/image-search-feedback'
import { ImageSearchGroupLabel } from '../search-bar/image-search/image-search-group-label'
import { ImageSearchSequelLine } from '../search-bar/image-search/image-search-franchise-lines'
import { ImageSearchResultRow } from '../search-bar/image-search/image-search-result-row'
import { useImageSearch } from '../search-bar/image-search/use-image-search'
import { ImageSearchAnswer } from './image-search-answer'
import { ImageSearchFranchiseSection } from './image-search-franchise-section'
import { ImageSearchUploader } from './image-search-uploader'

export type ImageSearchPageViewProps = {
  /** Cached result; `null` when the search expired or the id is unknown. */
  result: ImageSearchResult | null
  /** Id of the cached result (the `/search/image/<id>` segment). */
  id: string | null
}

function Findings({
  result,
  id,
}: {
  result: ImageSearchResult
  id: string | null
}) {
  const { franchise, results, scene, feedbackToken, candidateGroups } = result
  const unsure = franchise && !result.confident
  const answer = unsure ? franchise.primary : results[0]
  const key = feedbackToken ?? id ?? 'result'

  if (candidateGroups && !franchise) {
    return (
      <ImageSearchCandidates
        key={key}
        groups={candidateGroups}
        token={feedbackToken}
      />
    )
  }
  if (!answer) {
    return (
      <p role="status" className="text-on-surface-muted text-sm">
        No matching anime found in catalog. Try another frame, or pick a
        specific search layer.
      </p>
    )
  }
  const others = results.filter((card) => card.malId !== answer.malId)
  return (
    <div className="flex flex-col gap-6">
      <ImageSearchAnswer
        card={answer}
        scene={scene?.malId === answer.malId ? scene : undefined}
      />
      {franchise && unsure ? (
        <ImageSearchFranchiseSection
          key={key}
          franchise={franchise}
          token={feedbackToken}
        />
      ) : franchise ? (
        <ImageSearchSequelLine franchise={franchise} />
      ) : null}
      {others.length > 0 && !unsure ? (
        <section aria-label="Other matches" className="opacity-80">
          <ImageSearchGroupLabel label="Other matches" total={others.length} />
          <ul className="flex flex-col gap-1.5 px-1">
            {others.map((card) => (
              <ImageSearchResultRow key={card.malId} card={card} />
            ))}
          </ul>
        </section>
      ) : null}
      {feedbackToken ? (
        <ImageSearchFeedback key={key} token={feedbackToken} />
      ) : null}
    </div>
  )
}

/** Answer-first result page, or the expired state, plus the uploader. */
export function ImageSearchPageView({ result, id }: ImageSearchPageViewProps) {
  const search = useImageSearch()
  const { isDragging, dropHandlers } = search
  return (
    <div
      {...dropHandlers}
      data-dragging={isDragging ? 'true' : 'false'}
      className="relative min-h-[60dvh]"
    >
      {isDragging ? (
        <div
          aria-hidden="true"
          className="border-brand-700 bg-brand-950/80 rounded-editorial pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-3 border-2 border-dashed"
        >
          <IconPhotoUp className="text-editorial-ink size-6" />
          <span className="font-label text-on-surface text-sm">
            Release to search this image
          </span>
        </div>
      ) : null}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          {result ? (
            <Findings result={result} id={id} />
          ) : (
            <div role="status" className="flex flex-col gap-2 py-10">
              <p className="font-heading text-on-surface text-xl font-semibold">
                This search expired. Upload the image again.
              </p>
              <p className="text-on-surface-muted text-sm">
                Results are kept for a short time. Drop the image anywhere on
                this page or use the uploader.
              </p>
            </div>
          )}
        </div>
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <ImageSearchUploader search={search} />
        </aside>
      </div>
    </div>
  )
}
