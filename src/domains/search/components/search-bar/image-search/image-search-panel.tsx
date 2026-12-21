/**
 * Compact popover under the camera button: drop zone, image link and status.
 *
 * @module domains/search/components/search-bar/image-search/image-search-panel
 * @remarks
 * Anchored by its host (`POPOVER_HOST_CLASS`): right-aligned under the bar,
 * about 22rem wide, same border, radius and surface as the bar; no backdrop. The loading rule on its top edge reuses the shared `loading-bar`.
 */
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
    <section
      ref={panelRef}
      id={id}
      aria-label="Search by image"
      aria-busy={search.loading}
      data-dragging={dragging ? 'true' : 'false'}
      className="bg-surface-raised border-border-strong shadow-hard rounded-editorial relative flex flex-col gap-3 overflow-hidden border-2 p-3"
    >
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
      {search.error ? (
        <p
          role="alert"
          className="border-danger/60 bg-danger/15 rounded-editorial text-on-surface border px-3.5 py-2.5 text-sm"
        >
          {search.error}
        </p>
      ) : null}
    </section>
  )
}
