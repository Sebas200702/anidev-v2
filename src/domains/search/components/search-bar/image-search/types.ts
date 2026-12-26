/**
 * Types of the image search surfaces.
 *
 * @module domains/search/components/search-bar/image-search/types
 */
import type { useImageSearch } from './use-image-search'

/** The slice of {@link useImageSearch} the controls render. */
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
