/**
 * Drop zone, image link and error line of a search by image.
 *
 * @module domains/search/components/search-bar/image-search/image-search-body
 * @remarks
 * Shared by the popover panel and the `/search` landing; the wrapper element
 * stays with each of them.
 */
import { ImageSearchDropzone } from './image-search-dropzone'
import { ImageSearchFields } from './image-search-fields'
import type { PanelSearch } from './types'

type Props = {
  search: PanelSearch
  dragging: boolean
  dropHandlers?: Parameters<typeof ImageSearchDropzone>[0]['dropHandlers']
}

/** The controls of a search by image, as siblings of the caller's column. */
export function ImageSearchBody({ search, dragging, dropHandlers }: Props) {
  return (
    <>
      <ImageSearchDropzone
        file={search.file}
        previewUrl={search.previewUrl}
        isDragging={dragging}
        inputRef={search.fileInputRef}
        dropHandlers={dropHandlers}
        onFileChange={(event) => {
          const picked = event.target.files?.[0]
          if (picked) search.searchFile(picked)
        }}
        onClear={search.clearFile}
      />
      <ImageSearchFields
        imageUrl={search.imageUrl}
        onUrlChange={search.onUrlChange}
        onEnter={() => void search.submit()}
        hideDivider
        action={
          <button
            type="button"
            disabled={!search.canSubmit}
            onClick={() => void search.submit()}
            className="button-primary h-11 shrink-0 px-3.5! py-0!"
          >
            Search
          </button>
        }
      />
      {search.error ? (
        <p
          role="alert"
          className="border-danger/60 bg-danger/15 rounded-editorial text-on-surface border px-3.5 py-2.5 text-sm"
        >
          {search.error}
        </p>
      ) : null}
    </>
  )
}
