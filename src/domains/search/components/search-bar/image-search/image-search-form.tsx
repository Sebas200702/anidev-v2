/**
 * Query form of the image search: dropzone and image link.
 *
 * @module domains/search/components/search-bar/image-search/image-search-form
 * @remarks
 * The submit button lives outside, tied to this form through `form={formId}`.
 */
import type { useImageSearch } from './use-image-search'
import { FORM_ID } from './constants'
import { ImageSearchDropzone } from './image-search-dropzone'
import { ImageSearchFields } from './image-search-fields'

type Search = ReturnType<typeof useImageSearch>

/** `<form id>` with the two inputs, stacked. */
export function ImageSearchForm({
  search,
  formId = FORM_ID,
}: {
  search: Search
  formId?: string
}) {
  return (
    <form
      id={formId}
      onSubmit={search.onSubmit}
      className="flex flex-col gap-4 p-4"
    >
      <ImageSearchDropzone
        file={search.file}
        previewUrl={search.previewUrl}
        isDragging={search.isDragging}
        inputRef={search.fileInputRef}
        dropHandlers={search.dropHandlers}
        onFileChange={search.onFileChange}
        onClear={search.clearFile}
      />
      <ImageSearchFields
        imageUrl={search.imageUrl}
        onUrlChange={search.onUrlChange}
      />
    </form>
  )
}
