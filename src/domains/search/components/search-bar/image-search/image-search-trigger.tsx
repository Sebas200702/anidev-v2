/**
 * ImageSearchTrigger — camera button of the search bar and its popover.
 *
 * @module domains/search/components/search-bar/image-search/image-search-trigger
 * @remarks
 * Toggles {@link ImageSearchPanel}, a compact popover rendered into the host the
 * search bar leaves under the camera (`hostId`). Only the bar takes a drop:
 * no overlay, no page-wide drop target.
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconCamera } from '@tabler/icons-react'
import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { ImageSearchPanel } from './image-search-panel'
import { useImagePanel } from './use-image-panel'
import { useImageSearch } from './use-image-search'

type Props = {
  /** `id` of the element under the bar that holds the panel. */
  hostId: string
}

/** Compact camera icon button that toggles the image-search panel. */
export function ImageSearchTrigger({ hostId }: Props) {
  const panelId = useId()
  const search = useImageSearch()
  const panel = useImagePanel(search)
  const [host, setHost] = useState<HTMLElement | null>(null)

  useEffect(() => {
    setHost(document.getElementById(hostId))
  }, [hostId])

  return (
    <>
      <button
        ref={panel.triggerRef}
        type="button"
        aria-label={clientText('Search by image')}
        title={clientText('Search by image')}
        aria-expanded={panel.open}
        aria-controls={panelId}
        onClick={panel.toggle}
        className="text-on-surface-subtle hover:text-editorial-ink focus-visible:outline-focus rounded-editorial flex size-9 shrink-0 items-center justify-center transition-colors hover:cursor-pointer hover:bg-neutral-800/60 focus-visible:outline-2 focus-visible:outline-offset-2 aria-expanded:text-editorial-ink"
      >
        <IconCamera aria-hidden="true" className="size-5" />
      </button>
      {panel.open && host
        ? createPortal(
            <ImageSearchPanel
              id={panelId}
              search={search}
              dragging={panel.dragging}
              panelRef={panel.panelRef}
            />,
            host
          )
        : null}
    </>
  )
}
