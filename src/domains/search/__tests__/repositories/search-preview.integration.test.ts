/**
 * Integration tests for the quick-search preview queries against Postgres.
 *
 * @module domains/search/__tests__/repositories/search-preview.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Every query must run against the real schema; the
 * content checks only apply to a full MAL catalog (Frieren, YOASOBI,
 * Madhouse / LaLa) and return early on the E2E seed.
 */
import { beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('searchPreviewRepository (integration)', () => {
  let repo: (typeof import('@search/repositories/search-preview'))['searchPreviewRepository']

  beforeAll(async () => {
    await import('dotenv/config')
    repo = (await import('@search/repositories/search-preview'))
      .searchPreviewRepository
  })

  it.each([
    ['anime', 52991],
    ['manga', 126287],
    ['music', 12476],
    ['characters', 184947],
    ['artists', 5088],
    ['staff', 17215],
    ['studios', 11],
    ['magazines', 11],
  ] as const)('runs the %s preview query', async (type, id) => {
    const row = await repo.getPreviewRow(type, id)
    expect(row === undefined || typeof row === 'object').toBe(true)
  })

  it('links a manga to its anime adaptation by title', async () => {
    const manga = await repo.getPreviewRow('manga', 126287)
    if (!manga) return
    expect(manga.adaptation?.malId).toBe(52991)
    expect(manga.authors.length).toBeGreaterThan(0)
  })

  it('lists Japanese then English voice actors first', async () => {
    const frieren = await repo.getPreviewRow('characters', 184947)
    if (!frieren) return
    const languages = frieren.voiceCast.map(({ language }) => language)
    expect(languages.slice(0, 2)).toEqual(['Japanese', 'English'])
    expect(frieren.appearances.length).toBeLessThanOrEqual(3)
  })

  it('lists the dub languages of a voice actor, most voiced first', async () => {
    const actor = await repo.getPreviewRow('staff', 17215)
    if (!actor) return
    expect(actor.languages[0]).toBe('Japanese')
    expect(new Set(actor.languages).size).toBe(actor.languages.length)
  })

  it('keeps the other songs of the artist off the previewed anime', async () => {
    const yuusha = await repo.getPreviewRow('music', 12476)
    if (!yuusha) return
    const titles = yuusha.moreByArtist.map(({ animeTitle }) => animeTitle)
    expect(titles).not.toContain(yuusha.anime?.title)
  })

  it('reads a merged producer id as studio and as magazine', async () => {
    const studio = await repo.getPreviewRow('studios', 11)
    const magazine = await repo.getPreviewRow('magazines', 11)
    if (!studio || !magazine) return
    expect(studio.studioWorks).toBeGreaterThan(0)
    expect(magazine.works).toBeGreaterThan(magazine.publishing)
  })
})
