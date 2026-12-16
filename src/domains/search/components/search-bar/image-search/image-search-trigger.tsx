/**
 * ImageSearchTrigger — camera button of the search bar that opens the dialog.
 *
 * @module domains/search/components/search-bar/image-search/image-search-trigger
 * @remarks
 * Submits an uploaded image file (`FormData`) or an image URL (JSON) to
 * `POST /api/search/image` and renders the matched layer metadata and anime
 * results. The state outlives the dialog, so closing and reopening keeps the
 * last search. `idle` and `empty` are the shared illustrations, passed as
 * Astro slots.
 */
import { IconCamera } from '@tabler/icons-react'
import { type ReactNode, useCallback, useRef, useState } from 'react'
import { ImageSearchDialog } from './image-search-dialog'
import { useImageSearch } from './use-image-search'

type Props = {
  idle?: ReactNode
  empty?: ReactNode
}

/** Compact camera icon button that opens the visual search dialog. */
export function ImageSearchTrigger({ idle, empty }: Props) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const search = useImageSearch()

  const handleClose = useCallback(() => {
    setOpen(false)
    requestAnimationFrame(() => {
      triggerRef.current?.focus()
    })
  }, [])

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Search by image"
        title="Search by image"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="text-on-surface-subtle hover:text-editorial-ink focus-visible:outline-focus rounded-editorial flex size-9 shrink-0 items-center justify-center transition-colors hover:cursor-pointer hover:bg-neutral-800/60 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <IconCamera aria-hidden="true" className="size-5" />
      </button>
      {open && typeof document !== 'undefined' ? (
        <ImageSearchDialog
          search={search}
          onClose={handleClose}
          idle={idle}
          empty={empty}
        />
      ) : null}
    </>
  )
}
