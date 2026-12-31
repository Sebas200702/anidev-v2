/**
 * The `search_catalog` tool, called from code: it keeps the parental floor.
 *
 * @module domains/news/services/subject-lookup/search
 */
export interface Hit {
  id: number
  name: string | null
  birthday?: string | null
  /** Of a character. */
  work?: string | null
}

export const search = async (
  query: string,
  catalog: string
): Promise<Hit[]> => {
  // Loaded on use: whoever only composes needs no search of the site.
  const { searchCatalogTool } = await import('@search/tools')
  const input = { query, catalog, limit: 10 }
  const [, body] = (await searchCatalogTool.call(input)).split('\n')
  return JSON.parse(body).list ?? []
}
