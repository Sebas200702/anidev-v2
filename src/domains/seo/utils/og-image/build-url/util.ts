/**
 * Builder of the public URL of a card.
 *
 * @module domains/seo/utils/og-image/build-url
 */
import type { OgSection } from '@seo/constants/og-image'

/**
 * Path of the Open Graph card of an entity page (relative to the site).
 *
 * @remarks Make it absolute with the site origin before it goes into
 * `og:image`. The overview (or no tab) is the bare `/og/<section>/<id>.png`.
 * @param section - Entity section
 * @param id - Entity id (the one in the page URL)
 * @param tab - Tab id; `overview` and `undefined` mean the entity card
 * @example
 * ```typescript
 * buildOgImageUrl('anime', 1, 'characters') // '/og/anime/1/characters.png'
 * ```
 */
export const buildOgImageUrl = (
  section: OgSection,
  id: number,
  tab?: string
): string =>
  tab && tab !== 'overview'
    ? `/og/${section}/${id}/${tab}.png`
    : `/og/${section}/${id}.png`
