/**
 * Compact popover under the camera button: drop zone, image link and status.
 *
 * @module domains/search/components/search-bar/image-search/image-search-panel
 * @remarks
 * Anchored by its host (`POPOVER_HOST_CLASS`): right-aligned under the bar,
 * about 22rem wide, same border, radius and surface as the bar; no backdrop. The loading rule on its top edge reuses the shared `loading-bar`.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { RefObject } from 'react'
import { ImageSearchBody } from './image-search-body'
import type { PanelSearch } from './types'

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
      aria-label={clientText('Search by image')}
      aria-busy={search.loading}
      data-dragging={dragging ? 'true' : 'false'}
      className="bg-surface-raised border-border-strong shadow-hard rounded-editorial relative flex flex-col gap-3 overflow-hidden border-2 p-3"
    >
      <ImageSearchBody search={search} dragging={dragging} />
    </section>
  )
}
