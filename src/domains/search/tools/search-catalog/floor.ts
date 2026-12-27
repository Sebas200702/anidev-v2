/**
 * The parental floor the cards of two catalogs cannot decide by themselves.
 *
 * @module domains/search/tools/search-catalog/floor
 * @remarks Both ask the `*_by_id` tool of the owner, which keeps the floor. An
 * entry that cannot be checked counts as hidden.
 */
import type { AiTool } from '@ai/tools'
import { animeByIdTool } from '@anime/tools'
import { staffByIdTool } from '@people/tools'
import type { CatalogSearchResult } from '@search/types/catalog-search-service-types'
import type { Hit } from './schema'

/** Checks running at once: each may take a database connection. */
const AT_ONCE = 2

const isShown = async (tool: AiTool, id: number) => {
  const [, body] = (await tool.call({ id })).split('\n')
  return !('error' in JSON.parse(body))
}

const shownIds = async (tool: AiTool, ids: number[]) => {
  const asked = [...new Set(ids)]
  const shown = new Set<number>()
  for (let at = 0; at < asked.length; at += AT_ONCE) {
    const batch = asked.slice(at, at + AT_ONCE)
    const answers = await Promise.all(batch.map((id) => isShown(tool, id)))
    for (const [index, id] of batch.entries()) {
      if (answers[index]) shown.add(id)
    }
  }
  return shown
}

/**
 * Staff search has no floor, and the anime of a song may be an adult one.
 *
 * @param hits - In the order of the cards of `page`
 */
export const applyFloor = async (
  page: CatalogSearchResult,
  hits: Hit[]
): Promise<Hit[]> => {
  if (page.type === 'staff') {
    const ids = hits.map(({ id }) => id)
    const shown = await shownIds(staffByIdTool, ids)
    return hits.filter(({ id }) => shown.has(id))
  }
  if (page.type !== 'music') return hits
  const ids = page.list.flatMap(({ anime }) => (anime ? [anime.malId] : []))
  const shown = await shownIds(animeByIdTool, ids)
  return hits.map((hit, index) => {
    const anime = page.list[index].anime
    return anime && shown.has(anime.malId) ? { ...hit, work: anime.title } : hit
  })
}
