/**
 * Resolves legacy entity paths (`/characters/:id`, `/people/:id`…) to the
 * canonical slug page.
 *
 * @module domains/seo/utils/resolve-legacy-entity/util
 * @remarks
 * The API and mappers never emit these paths (see `buildCatalogHref`); they
 * exist because older payloads were indexed and shared. Every path ignores a
 * trailing slug or tab and lands on the entity's Overview.
 */
import { resolveAnimePage } from '@anime/utils/resolve-anime-page'
import { resolveArtistPage } from '@music/utils/resolve-artist-page'
import {
  resolveCharacterPage,
  resolvePersonPage,
} from '@people/utils/resolve-people-page'
import {
  loadMagazinePage,
  MAGAZINE_PAGE_SECTION,
  MAGAZINE_PAGE_TABS,
} from '@producer/utils/magazine-page'
import {
  loadStudioPage,
  STUDIO_PAGE_SECTION,
  STUDIO_PAGE_TABS,
} from '@producer/utils/studio-page'
import { parseEntityId, resolveEntityPage } from '@utils/entity-route'
import type { LegacyEntityKind, LegacyEntityResolution } from './types'

type PageResolution = { kind: string; location?: string }

const toLegacy = ({
  kind,
  location,
}: PageResolution): LegacyEntityResolution => {
  if (kind === 'redirect' && location) return { kind: 'redirect', location }
  if (kind === 'degraded') return { kind: 'degraded' }
  return { kind: 'not-found' }
}

const studio = (id: string) =>
  resolveEntityPage({
    section: STUDIO_PAGE_SECTION,
    malId: id,
    knownTabs: STUDIO_PAGE_TABS,
    load: loadStudioPage,
  })

const magazine = (id: string) =>
  resolveEntityPage({
    section: MAGAZINE_PAGE_SECTION,
    malId: id,
    knownTabs: MAGAZINE_PAGE_TABS,
    load: loadMagazinePage,
  })

/**
 * A producer is a studio when it has anime, otherwise a magazine when it
 * serializes manga; a producer that is both goes to the studio.
 */
const resolveProducer = async (id: string): Promise<LegacyEntityResolution> => {
  const asStudio = await studio(id)
  if (asStudio.kind === 'redirect') return toLegacy(asStudio)
  const asMagazine = await magazine(id)
  if (asMagazine.kind === 'redirect') return toLegacy(asMagazine)
  return asStudio.kind === 'degraded' || asMagazine.kind === 'degraded'
    ? { kind: 'degraded' }
    : { kind: 'not-found' }
}

/** `/watch/:id` → the first episode, once the anime is known to exist. */
const resolveWatch = async (id: string): Promise<LegacyEntityResolution> => {
  const resolved = await resolveAnimePage({ malId: id })
  if (resolved.kind !== 'redirect') return toLegacy(resolved)
  const malId = parseEntityId(id)
  return malId === undefined
    ? { kind: 'not-found' }
    : { kind: 'redirect', location: `/anime/${malId}/episode/1` }
}

/**
 * Decides where a legacy entity path goes.
 *
 * @param input - Legacy section and the raw id segment
 * @returns `redirect` (301 target, no query string), `not-found` (invalid or
 *   unknown id) or `degraded` (the source failed: render a 503)
 */
export const resolveLegacyEntity = async ({
  kind,
  id,
}: {
  kind: LegacyEntityKind
  id: string | undefined
}): Promise<LegacyEntityResolution> => {
  if (id === undefined || parseEntityId(id) === undefined) {
    return { kind: 'not-found' }
  }
  switch (kind) {
    case 'characters':
      return toLegacy(await resolveCharacterPage({ malId: id }))
    case 'people':
      return toLegacy(await resolvePersonPage({ malId: id }))
    case 'artists':
      return toLegacy(await resolveArtistPage({ id }))
    case 'studios':
      return toLegacy(await studio(id))
    case 'magazines':
      return toLegacy(await magazine(id))
    case 'producers':
      return resolveProducer(id)
    case 'watch':
      return resolveWatch(id)
  }
}
