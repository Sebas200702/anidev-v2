/**
 * Unit tests for the enriched anime and manga quick-search rows.
 *
 * @module shared/__tests__/components/quick-search-rows-titles
 */
import { describe, expect, it } from 'vitest'
import { toQuickRows } from '@components/quick-search/rows/mapper'

describe('toQuickRows — enriched titles', () => {
  it('leads with the English title and the full broadcast facts', () => {
    const [row] = toQuickRows('anime', [
      {
        malId: 52991,
        title: 'Sousou no Frieren',
        titleEnglish: "Frieren: Beyond Journey's End",
        type: 'TV',
        year: 2023,
        season: 'fall',
        episodes: 28,
        studio: 'Madhouse',
        rank: 1,
        status: 'Finished Airing',
        score: 9.24,
      },
    ])
    expect(row).toMatchObject({
      title: "Frieren: Beyond Journey's End",
      subtitle: 'Sousou no Frieren',
      meta: 'TV · FALL 2023 · 28 EP · MADHOUSE',
      score: '9.24',
      note: '#1 RANKED',
    })
  })

  it('adds volumes and serialization to manga', () => {
    const [row] = toQuickRows('manga', [
      {
        malId: 126287,
        title: 'Sousou no Frieren',
        titleEnglish: "Frieren: Beyond Journey's End",
        type: 'manga',
        year: 2020,
        chapters: 147,
        volumes: 15,
        serialization: 'Shounen Sunday',
      },
    ])
    expect(row).toMatchObject({
      subtitle: 'Sousou no Frieren · Shounen Sunday',
      meta: 'MANGA · 2020 · 147 CH · 15 VOL',
    })
  })
})
