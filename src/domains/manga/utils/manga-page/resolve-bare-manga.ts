/**
 * Resolver of the bare `/manga/:malId` redirect page.
 *
 * @module domains/manga/utils/manga-page/resolve-bare-manga
 */
import { buildMangaHref } from '@manga/utils/manga-chapter-href'
import { InfraError } from '@shared/errors/app-error'
import { parseEntityId } from '@utils/entity-route'

/** Outcome of the bare manga URL. */
export type BareMangaResolution =
  | { kind: 'redirect'; location: string }
  | { kind: 'not-found' }
  | { kind: 'degraded' }

/**
 * Validates the id and loads the manga to find its canonical slug URL.
 *
 * @param input - Raw `malId` param and the loader (it may throw)
 * @returns `redirect` (301 target), `not-found`, or `degraded` when the
 *   loader fails with an {@link InfraError} (the page answers 503)
 */
export const resolveBareManga = async ({
  malId: rawMalId,
  load,
}: {
  malId: string | undefined
  load: (malId: number) => Promise<{ slug: string }>
}): Promise<BareMangaResolution> => {
  const malId = parseEntityId(rawMalId)
  if (malId === undefined) return { kind: 'not-found' }
  try {
    const { slug } = await load(malId)
    return slug
      ? { kind: 'redirect', location: buildMangaHref(malId, slug) }
      : { kind: 'not-found' }
  } catch (error) {
    return error instanceof InfraError
      ? { kind: 'degraded' }
      : { kind: 'not-found' }
  }
}
