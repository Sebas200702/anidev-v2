/**
 * Links built from the external ids of an entity.
 *
 * @module domains/people/utils/external-id-links/util
 */
import type { StoredLink } from '@people/utils/external-links'
import { ID_SOURCES, SINGLE_ID_SOURCES } from './sources'
import type { ExternalIdRow, LinkedEntity } from './types'

const pageOf = (
  { source, value }: ExternalIdRow,
  entity: LinkedEntity
): StoredLink[] => {
  const found = Object.hasOwn(ID_SOURCES, source) ? ID_SOURCES[source] : null
  const id = value.trim()
  const url = found?.format.test(id) ? found.url[entity]?.(id) : undefined
  return found && url ? [{ site: found.site, url }] : []
}

/**
 * One link per id whose source and format have a public page. A source that
 * gives one id per person draws none when the rows hold two different ones.
 */
export const toIdLinks = (
  rows: ExternalIdRow[],
  entity: LinkedEntity
): StoredLink[] => {
  const ids = new Map<string, Map<string, StoredLink>>()
  for (const row of rows) {
    for (const link of pageOf(row, entity)) {
      const found = ids.get(row.source) ?? new Map<string, StoredLink>()
      const key = row.value.trim().toLowerCase()
      if (!found.has(key)) found.set(key, link)
      ids.set(row.source, found)
    }
  }
  return [...ids].flatMap(([source, found]) =>
    SINGLE_ID_SOURCES.has(source) && found.size > 1 ? [] : [...found.values()]
  )
}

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
