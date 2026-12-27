/**
 * @module domains/media/mappers/media-url/mapper
 * @remarks Builds semantic on-site media optimization URLs from entity metadata. Output paths
 * follow `/media/{entity}/{id}/[{slug}/]{type}/[{size}/][{index}]` with optional `w`, `q`,
 * and `source` query parameters.
 *
 * URLs are **origin-relative**. The absolute origin is resolved by the browser against the
 * document it is served from, so images must always hit the same origin as the page —
 * `img-src 'self'` covers it, an `APP_BASE_URL`-pinned origin does not (dev port bumps,
 * preview deploys). Add the origin at the consumer if a context truly needs absolute URLs
 * (e.g. `og:image` meta tags), never inside the markup-rendering path.
 */
import { RAW_ENTITIES, STREAMED_ENTITY_IMAGE_TYPES } from '@media/constants'
import { withMediaRevision } from '@utils/media-revision'
import type { BuildMediaUrlInput } from './types'

/**
 * Constructs a relative on-site media optimization URL from entity metadata.
 *
 * @remarks Entity and media type segments are lowercased and trimmed. Invalid size values are
 * omitted rather than producing malformed paths. Positive integer `index` values append a
 * 1-based asset selector segment consumed by {@link mapIndexedMediaAsset}.
 * @param input - Entity, media type, size, slug, index, and optional transform query params
 * @returns Origin-relative media URL (served by the same origin as the document)
 * @throws Does not throw; silently drops invalid optional segments
 * @see {@link parseMediaPath} for parsing these paths back into {@link SemanticMediaPath}
 * @see {@link mediaService.optimizeMedia} for serving optimized bytes from the path
 * @example
 * ```typescript
 * buildMediaUrl({
 *   entity: 'anime',
 *   entity_id: 5114,
 *   type: 'poster',
 *   size: 'large',
 *   source: 'myanimelist',
 *   width: 400,
 *   quality: 75,
 * })
 * // "/media/anime/5114/poster/large?w=400&q=75&source=myanimelist"
 *
 * buildMediaUrl({
 *   entity: 'anime',
 *   entity_id: 5114,
 *   slug: 'fullmetal-alchemist-brotherhood',
 *   type: 'banner',
 * })
 * // "/media/anime/5114/fullmetal-alchemist-brotherhood/banner"
 * ```
 */
export const buildMediaUrl = ({
  entity,
  entity_id: id,
  type,
  size,
  slug,
  index,
  width,
  quality,
  source,
  version,
}: BuildMediaUrlInput): string => {
  const safeEntity = entity.trim().toLowerCase()
  const safeType = type.trim().toLowerCase()
  const safeSize =
    size === 'small' || size === 'large' || size === 'default'
      ? size
      : undefined
  const safeSlug = slug?.trim()
  const safeIndex =
    typeof index === 'number' && Number.isInteger(index) && index > 0
      ? index
      : undefined

  const basePath = safeSlug
    ? `/media/${safeEntity}/${id}/${safeSlug}/${safeType}`
    : `/media/${safeEntity}/${id}/${safeType}`
  const pathWithSize = safeSize ? `${basePath}/${safeSize}` : basePath
  const path = safeIndex ? `${pathWithSize}/${safeIndex}` : pathWithSize

  const params = new URLSearchParams()
  if (typeof width === 'number' && width > 0) {
    params.set('w', String(width))
  }
  if (typeof quality === 'number' && quality > 0) {
    params.set('q', String(quality))
  }
  if (source) {
    params.set('source', source)
  }

  if (version) {
    params.set('v', version)
  }

  const query = params.toString()
  const url = query ? `${path}?${query}` : path
  // Audio and video are fixed files, and the player reads their URLs.
  const isStream =
    RAW_ENTITIES.has(safeEntity) && !STREAMED_ENTITY_IMAGE_TYPES.has(safeType)
  return isStream ? url : withMediaRevision(url)
}
