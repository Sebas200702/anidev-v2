/**
 * Route helpers shared by the entity pages (manga, studio, magazine…).
 *
 * @module shared/utils/entity-route/util
 * @remarks
 * `/{section}/{malId}/{slug}` is Overview and `/{section}/{malId}/{slug}/{tab}`
 * the other tabs; a stale slug 301s to the canonical one keeping the tab,
 * `/overview` 301s to the bare URL and an unknown tab is a 404. The caller
 * still 302s a known tab without data to Overview (see
 * {@link isTabAvailable}).
 */
import type { EntityTab } from '@components/entity-page'
import { InfraError } from '@shared/errors/app-error'
import { slugify } from '@utils/string'
import {
  ENTITY_FALLBACK_SLUG,
  ENTITY_ID_MAX,
  ENTITY_ID_PATTERN,
  ENTITY_OVERVIEW_TAB,
} from './constants'
import type {
  EntityRouteResolution,
  EntityRouteTarget,
  EntityTabInput,
  LoadedEntity,
} from './types'

/**
 * Parses a route param into a MyAnimeList id.
 *
 * @param raw - Raw `Astro.params.malId`
 * @returns A positive int32, or `undefined` for anything non-canonical
 */
export const parseEntityId = (raw: string | undefined): number | undefined => {
  if (raw === undefined || !ENTITY_ID_PATTERN.test(raw)) return undefined
  const id = Number(raw)
  return id <= ENTITY_ID_MAX ? id : undefined
}

/**
 * Canonical slug of an entity name.
 *
 * @param name - Display name
 * @returns The slug, or a neutral fallback for names without letters or digits
 */
export const buildEntitySlug = (name: string): string =>
  slugify(name) || ENTITY_FALLBACK_SLUG

/**
 * URL of an entity tab; Overview is the bare URL.
 *
 * @example
 * ```ts
 * buildEntityHref({ section: 'manga', malId: 2, slug: 'berserk' }, 'staff')
 * // '/manga/2/berserk/staff'
 * ```
 */
export const buildEntityHref = (
  { section, malId, slug }: EntityRouteTarget,
  tab: string = ENTITY_OVERVIEW_TAB
): string => {
  const base = `/${section}/${malId}/${encodeURIComponent(slug)}`
  return tab === ENTITY_OVERVIEW_TAB ? base : `${base}/${tab}`
}

/** Turns declared tabs into the links of the tab bar. */
export const buildEntityTabs = (
  target: EntityRouteTarget,
  tabs: EntityTabInput[]
): EntityTab[] =>
  tabs.map(({ id, label, count }) => ({
    id,
    label,
    count,
    href: buildEntityHref(target, id),
  }))

/** Whether the data backs the requested tab (Overview always exists). */
export const isTabAvailable = (
  tab: string,
  available: readonly string[]
): boolean => tab === ENTITY_OVERVIEW_TAB || available.includes(tab)

/**
 * Validates the request, loads the entity and decides what to do with it.
 *
 * @param input - Route params, the section's known tabs and its loader
 * @returns `ok` to render, `redirect` (301) to the canonical URL, `not-found`
 *   or `degraded` (the main source failed: render a 503)
 */
export const resolveEntityPage = async <T>({
  section,
  malId: rawId,
  slug,
  tab: rawTab,
  knownTabs,
  load,
}: {
  section: string
  malId: string | undefined
  slug?: string
  tab?: string
  knownTabs: readonly string[]
  load: (malId: number) => Promise<LoadedEntity<T> | null>
}): Promise<EntityRouteResolution<T>> => {
  const malId = parseEntityId(rawId)
  const tab = rawTab ?? ENTITY_OVERVIEW_TAB
  if (malId === undefined || !knownTabs.includes(tab)) {
    return { kind: 'not-found' }
  }

  let loaded: LoadedEntity<T> | null
  try {
    loaded = await load(malId)
  } catch (error) {
    return error instanceof InfraError
      ? { kind: 'degraded' }
      : { kind: 'not-found' }
  }
  if (!loaded?.slug) return { kind: 'not-found' }

  const isExplicitOverview = rawTab === ENTITY_OVERVIEW_TAB
  if (slug !== loaded.slug || isExplicitOverview) {
    const target = { section, malId, slug: loaded.slug }
    return { kind: 'redirect', location: buildEntityHref(target, tab) }
  }
  return { kind: 'ok', data: loaded.data, tab, slug: loaded.slug }
}
