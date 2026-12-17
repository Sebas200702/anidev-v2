/**
 * Integration test of the S23 entry resolution against the dev catalog: a
 * "Black Clover" identification with season 2 resolves to mal 61967; a
 * franchise-only one is the grouped list. Read-only.
 *
 * @remarks
 * Opt-in via `RUN_DB_TESTS`; needs the Black Clover rows (34572, 61967).
 *
 * Run: `RUN_DB_TESTS=1 bun x vitest run llm-entries.integration`
 */
import { describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('resolveEntries (integration, Black Clover)', () => {
  const id = (over: Record<string, unknown>) => ({
    titleRomaji: 'Black Clover',
    titleEnglish: null,
    titleNative: null,
    seasonOrYear: null,
    franchise: 'Black Clover',
    confidence: 0.9,
    entryCertainty: 'franchise_only' as const,
    ...over,
  })

  async function load() {
    await import('dotenv/config')
    const { resolveEntries } = await import(
      '@search/services/image-search/entry-resolve'
    )
    const { defaultEntryProviders } = await import(
      '@search/services/image-search/entry-providers'
    )
    const { imageSearchRepository } = await import(
      '@search/repositories/image-search'
    )
    const rows = await imageSearchRepository.findByTitles(['Black Clover'])
    return { resolveEntries, providers: defaultEntryProviders(), rows }
  }

  it('names the 2nd season exactly with the season and year cues', async () => {
    const { resolveEntries, providers, rows } = await load()
    const res = await resolveEntries(
      rows,
      id({
        entryCertainty: 'exact_entry',
        seasonNumber: 2,
        seasonOrYear: 'Winter 2026',
        entryType: 'TV',
      }),
      true,
      providers
    )
    expect(res.confident).toBe(true)
    expect(res.groups[0]?.[0]?.malId).toBe(61967)
  })

  it('returns the franchise group, not confident, when franchise only', async () => {
    const { resolveEntries, providers, rows } = await load()
    const res = await resolveEntries(rows, id({}), true, providers)
    expect(res.confident).toBe(false)
    const ids = res.groups.flat().map((r) => r.malId)
    expect(ids).toEqual(expect.arrayContaining([34572, 61967]))
  })
})
