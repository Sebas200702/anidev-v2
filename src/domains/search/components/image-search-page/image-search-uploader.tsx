/**
 * Compact uploader of the result page: search another image (S26).
 *
 * @module domains/search/components/image-search-page/image-search-uploader
 * @remarks
 * Reuses the modal's form and `useImageSearch`; a successful search navigates
 * to its own result page. The whole page is a drop target (see the view), so
 * this card is where the keyboard and click paths live.
 */
import { IconLoader2 } from '@tabler/icons-react'
import { ImageSearchForm } from '../search-bar/image-search/image-search-form'
import type { useImageSearch } from '../search-bar/image-search/use-image-search'

const FORM_ID = 'image-search-page-form'

/** Dropzone + URL + layer, a submit button and the request error. */
export function ImageSearchUploader({
  search,
}: {
  search: ReturnType<typeof useImageSearch>
}) {
  return (
    <section
      aria-label="Search another image"
      className="bg-surface-raised border-border-strong rounded-editorial border-2"
    >
      <h2 className="plate-label border-border border-b px-4 py-3">
        Search another image
      </h2>
      <ImageSearchForm search={search} formId={FORM_ID} />
      {search.error ? (
        <p
          role="alert"
          className="border-danger/60 bg-danger/15 rounded-editorial text-on-surface mx-4 mb-4 border px-3.5 py-2.5 text-sm"
        >
          {search.error}
        </p>
      ) : null}
      <div className="border-border border-t p-4">
        <button
          type="submit"
          form={FORM_ID}
          disabled={!search.canSubmit}
          className="button-primary w-full justify-center"
        >
          {search.loading ? (
            <>
              <IconLoader2
                aria-hidden="true"
                className="size-4 motion-safe:animate-spin"
              />
              <span>Searching…</span>
            </>
          ) : (
            <span>Search Image</span>
          )}
        </button>
      </div>
    </section>
  )
}
