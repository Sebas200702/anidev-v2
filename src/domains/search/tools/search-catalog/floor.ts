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

/** Resolves at `deadline`, unless cleared first. */
const until = (deadline: number) => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const ended = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, deadline - Date.now())
  })
  return { ended, clear: () => clearTimeout(timer) }
}

/** The ids verified before `deadline`; no lookup starts after it. */
const shownIds = async (tool: AiTool, ids: number[], deadline: number) => {
  const asked = [...new Set(ids)]
  const shown = new Set<number>()
  const { ended, clear } = until(deadline)
  for (let at = 0; at < asked.length; at += AT_ONCE) {
    if (Date.now() >= deadline) break
    const checks = asked.slice(at, at + AT_ONCE).map(async (id) => {
      if (await isShown(tool, id)) shown.add(id)
    })
    await Promise.race([Promise.all(checks), ended])
  }
  clear()
  return new Set(shown)
}

/**
 * Staff search has no floor, and the anime of a song may be an adult one.
 *
 * @param hits - In the order of the cards of `page`
 * @param deadline - Epoch milliseconds when the checks end
 */
export const applyFloor = async (
  page: CatalogSearchResult,
  hits: Hit[],
  deadline: number
): Promise<Hit[]> => {
  if (page.type === 'staff') {
    const ids = hits.map(({ id }) => id)
    const shown = await shownIds(staffByIdTool, ids, deadline)
    return hits.filter(({ id }) => shown.has(id))
  }
  if (page.type !== 'music') return hits
  const ids = page.list.flatMap(({ anime }) => (anime ? [anime.malId] : []))
  const shown = await shownIds(animeByIdTool, ids, deadline)
  return hits.map((hit, index) => {
    const anime = page.list[index].anime
    return anime && shown.has(anime.malId) ? { ...hit, work: anime.title } : hit
  })
}
