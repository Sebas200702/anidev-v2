/**
 * Links built from the external ids of an entity.
 *
 * @module domains/people/utils/external-id-links/util
 */
import type { StoredLink } from '@people/utils/external-links'
import { ID_SOURCES } from './sources'
import type { ExternalIdRow, LinkedEntity } from './types'

/** One link per id whose source and format have a public page. */
export const toIdLinks = (
  rows: ExternalIdRow[],
  entity: LinkedEntity
): StoredLink[] =>
  rows.flatMap(({ source, value }) => {
    const found = Object.hasOwn(ID_SOURCES, source) ? ID_SOURCES[source] : null
    const id = value.trim()
    const url = found?.format.test(id) ? found.url[entity]?.(id) : undefined
    return found && url ? [{ site: found.site, url }] : []
  })

const hostOf = (url: string): string =>
  URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : ''

/** The stored links, then the id links to sites they do not already have. */
export const mergeLinks = (
  stored: StoredLink[],
  ids: StoredLink[]
): StoredLink[] => {
  const hosts = new Set(stored.map(({ url }) => hostOf(url)))
  return [...stored, ...ids.filter(({ url }) => !hosts.has(hostOf(url)))]
}
