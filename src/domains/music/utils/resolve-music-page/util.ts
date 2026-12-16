/**
 * Canonical-URL resolver for the `/music/[id]/[...slug]` page.
 *
 * @module domains/music/utils/resolve-music-page/util
 */
import {
  buildCatalogHref,
  buildCatalogSlug,
  parseEntityId,
} from '@utils/entity-route'

/** Discriminated SSR outcome of the song page. */
export type MusicPageResolution<T> =
  | { kind: 'ok'; data: T; href: string }
  | { kind: 'redirect'; location: string }
  | { kind: 'not-found' }

/**
 * Validates the id, loads the song and decides what the page does.
 *
 * @param input - Raw route params and the song loader (`null` = unknown id)
 * @returns `ok` (with the canonical `href`), `redirect` (301) to the canonical
 *   URL or `not-found`
 *
 * @remarks
 * `/music/:id` and a stale slug redirect to `/music/:id/:slug`. A title with
 * no slug keeps the bare `/music/:id` as canonical.
 */
export const resolveMusicPage = async <T extends { title: string }>({
  id: rawId,
  slug,
  load,
}: {
  id: string | undefined
  slug?: string
  load: (id: number) => Promise<T | null>
}): Promise<MusicPageResolution<T>> => {
  const id = parseEntityId(rawId)
  if (id === undefined) return { kind: 'not-found' }
  let data: T | null
  try {
    data = await load(id)
  } catch {
    return { kind: 'not-found' }
  }
  if (!data) return { kind: 'not-found' }
  const href = buildCatalogHref('music', id, data.title)
  if ((slug ?? '') !== buildCatalogSlug(data.title)) {
    return { kind: 'redirect', location: href }
  }
  return { kind: 'ok', data, href }
}
