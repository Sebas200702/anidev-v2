/**
 * Parsed image search request.
 *
 * @module domains/search/utils/image-request/types
 */
import type { ImageSearchMode } from '@search/schemas/image-search-schema'
import type { ImageInput } from '@search/services/image-search'

export type ParsedImageRequest = ImageInput & { mode?: ImageSearchMode }
