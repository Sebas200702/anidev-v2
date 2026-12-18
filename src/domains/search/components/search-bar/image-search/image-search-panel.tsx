/**
 * Inline panel under the search bar: drop zone, image link and status (S27 b).
 *
 * @module domains/search/components/search-bar/image-search/image-search-panel
 * @remarks
 * Attached to the bottom edge of the bar (same width, same frame, no
 * overlay). The loading rule on its top edge reuses the shared `loading-bar`.
 */
import { IconLoader2 } from '@tabler/icons-react'
import type { RefObject } from 'react'
import { ImageSearchDropzone } from './image-search-dropzone'
import { ImageSearchFields } from './image-search-fields'
import type { useImageSearch } from './use-image-search'

/** The slice of {@link useImageSearch} the panel renders. */
export type PanelSearch = Pick<
  ReturnType<typeof useImageSearch>,
  | 'file'
  | 'previewUrl'
  | 'imageUrl'
  | 'loading'
  | 'error'
  | 'canSubmit'
  | 'fileInputRef'
  | 'onUrlChange'
  | 'clearFile'
  | 'searchFile'
  | 'submit'
>

type Props = {
  id: string
  search: PanelSearch
  dragging: boolean
  panelRef: RefObject<HTMLDivElement | null>
}

/** Search-by-image panel; closes from the trigger hook, not from here. */
export function ImageSearchPanel({ id, search, dragging, panelRef }: Props) {
  return (
    <div
      ref={panelRef}
      id={id}
      role="region"
      aria-label="Search by image"
      aria-busy={search.loading}
      data-dragging={dragging ? 'true' : 'false'}
      className="bg-surface-raised border-border-strong shadow-hard rounded-b-editorial relative flex flex-col gap-4 border-2 border-t-0 p-4"
    >
      <div
        aria-hidden="true"
        data-loading-bar
        data-active={search.loading ? 'true' : 'false'}
        className="loading-bar loading-bar-absolute"
      />
      <ImageSearchDropzone
        file={search.file}
        previewUrl={search.previewUrl}
        isDragging={dragging}
        inputRef={search.fileInputRef}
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
      {search.loading ? (
        <p
          role="status"
          className="text-on-surface-muted flex items-center gap-2 text-sm"
        >
          <IconLoader2
            aria-hidden="true"
            className="size-4 motion-safe:animate-spin"
          />
          Searching…
        </p>
      ) : null}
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
