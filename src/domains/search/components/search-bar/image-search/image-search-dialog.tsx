/**
 * Dialog shell of the image search, built like the quick-search modal.
 *
 * @module domains/search/components/search-bar/image-search/image-search-dialog
 * @remarks
 * A native `<dialog>` (focus trap, Esc, focus return for free) carrying the
 * shared modal contract (`data-modal`: backdrop press and scroll lock come
 * from `@components/modal`), with the same frame as quick search: raised
 * surface, 2px strong border and hard shadow, a header bar with the loading
 * rule on its edge, a two-column body (query | results) and a footer bar
 * holding the primary action.
 */
import { initModals, openModal } from '@components/modal/script'
import { IconCamera, IconLoader2, IconX } from '@tabler/icons-react'
import { type ReactNode, useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { FORM_ID } from './constants'
import { ImageSearchForm } from './image-search-form'
import { ImageSearchResults } from './image-search-results'
import type { useImageSearch } from './use-image-search'

type Props = {
  search: ReturnType<typeof useImageSearch>
  onClose: () => void
  idle?: ReactNode
  empty?: ReactNode
}

/** Portal to `document.body`; opens itself modally on mount. */
export function ImageSearchDialog({ search, onClose, idle, empty }: Props) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    initModals()
    if (dialogRef.current) openModal(dialogRef.current)
  }, [])

  return createPortal(
    <dialog
      ref={dialogRef}
      data-modal
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto h-[min(90dvh,46rem)] w-[min(92vw,60rem)] max-w-none bg-transparent p-0 text-inherit backdrop:bg-neutral-950/70 max-sm:m-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full"
    >
      <div className="bg-surface-raised border-border-strong shadow-hard sm:rounded-editorial flex h-full flex-col sm:border-2">
        <div className="border-border relative flex items-center gap-3.5 border-b px-5 py-4">
          <IconCamera
            aria-hidden="true"
            className="text-focus size-5.5 shrink-0"
            strokeWidth={1.5}
          />
          <h2
            id={titleId}
            className="font-label text-on-surface min-w-0 flex-1 truncate text-lg sm:text-xl"
          >
            Search by Image
          </h2>
          <kbd className="font-label text-on-surface-muted border-border-strong bg-surface-overlay rounded-editorial hidden border border-b-2 px-1.5 py-0.5 text-[11px] sm:block">
            ESC
          </kbd>
          <button
            type="button"
            data-modal-close
            aria-label="Close modal"
            className="text-on-surface-muted hover:text-on-surface focus-visible:outline-focus -mr-1 grid size-11 place-items-center focus-visible:outline-2 focus-visible:outline-offset-2 sm:size-9"
          >
            <IconX aria-hidden="true" className="size-5" />
          </button>
          <div
            aria-hidden="true"
            data-loading-bar
            data-active={search.loading ? 'true' : 'false'}
            className="loading-bar loading-bar-absolute"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto sm:grid sm:grid-cols-[22rem_minmax(0,1fr)] sm:overflow-hidden">
          <div className="border-border sm:overflow-y-auto sm:border-r">
            <ImageSearchForm search={search} />
          </div>
          <div
            aria-busy={search.loading}
            className="min-w-0 transition-opacity duration-150 aria-busy:pointer-events-none aria-busy:opacity-50 sm:overflow-y-auto"
          >
            <ImageSearchResults
              result={search.result}
              error={search.error}
              idle={idle}
              empty={empty}
            />
          </div>
        </div>

        <div className="border-border bg-surface sm:rounded-b-editorial flex items-center gap-4 border-t px-4 py-3">
          <button
            type="submit"
            form={FORM_ID}
            disabled={!search.canSubmit}
            className="button-primary ml-auto px-3.5! py-2!"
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
      </div>
    </dialog>,
    document.body
  )
}
