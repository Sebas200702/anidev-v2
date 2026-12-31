/**
 * Static preview of the image-search panel states, for the showcase.
 *
 * @module domains/search/components/search-bar/image-search/image-search-panel-preview
 */
import { clientText } from '@shared/i18n/translate/client'
import { createRef } from 'react'
import { ImageSearchPanel } from './image-search-panel'
import type { PanelSearch } from './types'

/** States the showcase can force. */
export type PanelPreviewState = 'open' | 'dragging' | 'error'

type Props = {
  state?: PanelPreviewState
  error?: string
}

const noop = () => {}

/** The panel with fixed state; nothing is sent. */
export function ImageSearchPanelPreview({ state = 'open', error }: Props) {
  const search: PanelSearch = {
    file: null,
    previewUrl: null,
    imageUrl: '',
    loading: false,
    error:
      state === 'error'
        ? error ||
          clientText(
            'Network error while searching by image. Please try again.'
          )
        : null,
    canSubmit: false,
    fileInputRef: createRef<HTMLInputElement>(),
    onUrlChange: noop,
    clearFile: noop,
    searchFile: noop,
    submit: () => Promise.resolve(),
  }
  return (
    <ImageSearchPanel
      id="image-search-panel-preview"
      search={search}
      dragging={state === 'dragging'}
      panelRef={createRef<HTMLDivElement>()}
    />
  )
}
