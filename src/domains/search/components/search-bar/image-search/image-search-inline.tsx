/**
 * Search by image in the page: drop zone, image link and status.
 *
 * @module domains/search/components/search-bar/image-search/image-search-inline
 * @remarks
 * Island of the `/search` landing over the same {@link useImageSearch} state
 * as the popover; a picked or dropped file is searched at once.
 */
import { ImageSearchBody } from './image-search-body'
import { useImageSearch } from './use-image-search'

/** The landing's image search. */
export function ImageSearchInline() {
  const search = useImageSearch()
  return (
    <div className="flex flex-col gap-3" aria-busy={search.loading}>
      <ImageSearchBody
        search={search}
        dragging={search.isDragging}
        dropHandlers={search.dropHandlers}
      />
    </div>
  )
}
