/**
 * Search by image in the page: drop zone, image link and status.
 *
 * @module domains/search/components/search-bar/image-search/image-search-inline
 * @remarks
 * Island of the `/search` landing over the same {@link useImageSearch} state
 * as the popover; a picked or dropped file is searched at once.
 */
import { ImageSearchDropzone } from './image-search-dropzone'
import { ImageSearchFields } from './image-search-fields'
import { useImageSearch } from './use-image-search'

/** The landing's image search. */
export function ImageSearchInline() {
  const search = useImageSearch()
  return (
    <div className="flex flex-col gap-3" aria-busy={search.loading}>
      <ImageSearchDropzone
        file={search.file}
        previewUrl={search.previewUrl}
        isDragging={search.isDragging}
        inputRef={search.fileInputRef}
        dropHandlers={search.dropHandlers}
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
    </div>
  )
}
