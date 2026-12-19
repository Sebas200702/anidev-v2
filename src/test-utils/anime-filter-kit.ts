/**
 * Test helper: SQL rendering of the anime list filters for repository unit tests.
 *
 * @module test-utils/anime-filter-kit
 * @remarks
 * Import it only after `@config/env` is mocked with a `DATABASE_URL` (the test file's own
 * `vi.mock`), because it loads the real `@db/client` lazily:
 * `const { toSql } = await (await import('@/test-utils/anime-filter-kit')).loadAnimeFilterKit()`.
 */
export const loadAnimeFilterKit = async () => {
  const { and } = await import('drizzle-orm')
  const { db } = await import('@db/client')
  const { anime } = await import('@db/schemas/anime')
  const { buildAnimeListFilters } = await import(
    '@anime/repositories/anime-list/filters'
  )
  const { mapAnimeFilters } = await import('@anime/mappers/anime-filters')
  const { animeFiltersParamsSchema } = await import(
    '@anime/schemas/anime-list-schema'
  )

  const toSql = (filters: Parameters<typeof buildAnimeListFilters>[0]) =>
    db
      .select()
      .from(anime)
      .where(and(...buildAnimeListFilters(filters)))
      .toSQL()

  return { toSql, mapAnimeFilters, animeFiltersParamsSchema }
}
