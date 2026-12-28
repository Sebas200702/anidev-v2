/**
 * Lines of the cast and staff cards, and the base they are drawn on.
 *
 * @module domains/anime/__tests__/components/anime-people-cards
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildCastVoices } from '@anime/components/anime-cast/helpers'
import { getPositionLines } from '@anime/components/anime-staff-list/helpers'
import type { AnimeCharacter } from '@anime/types'

const read = (path: string) =>
  readFileSync(join(process.cwd(), 'src/domains', path), 'utf8')

const voice = (language: string, malId: number) => ({
  language,
  person: { malId, name: 'Park, Romi', imageUrl: null },
})

describe('cast voices', () => {
  it('counts the other dubs of the shown voice actor', () => {
    const [japanese, german] = buildCastVoices(
      {
        voiceActors: [voice('Japanese', 1), voice('English', 2)],
      } as unknown as AnimeCharacter,
      [
        { id: 'japanese', label: 'Japanese', count: 1 },
        { id: 'german', label: 'German', count: 0 },
      ]
    )

    expect(japanese.others).toBe(1)
    expect(german.others).toBe(0)
  })
})

describe('getPositionLines', () => {
  it('leads with the first position and counts the ones past the second', () => {
    expect(
      getPositionLines([
        'Theme Song',
        'Composition, Lyrics',
        'Arrangement',
        'Theme Song',
      ])
    ).toEqual(['Theme Song', 'Composition +2'])
    expect(getPositionLines(['Director', 'Script'])).toEqual([
      'Director',
      'Script',
    ])
    expect(getPositionLines(['Director'])).toEqual(['Director'])
    expect(getPositionLines([])).toEqual([])
  })
})

describe('cast and staff cards', () => {
  it('split the cast art by a neutral diagonal, with no accent badge', () => {
    const card = read('anime/components/anime-cast/cast-card.astro')

    expect(card).toContain('<CardTile')
    expect(card).toContain('polygon(0_60%,100%_50%')
    expect(card).toContain('data-cast-voice')
    expect(card).toContain('data-spoiler="cast"')
    expect(card).not.toContain('bg-editorial-accent')
  })

  it('draws the cast row on the row base, without an arrow', () => {
    const row = read('anime/components/anime-cast/cast-row.astro')

    expect(row).toContain('<CardRow')
    expect(row).not.toContain('arrow')
    expect(row).not.toContain('bg-editorial-accent')
  })

  it('draws staff on the shared card and row', () => {
    expect(
      read('anime/components/anime-staff-list/staff-grid.astro')
    ).toContain('<PortraitCard')
    expect(
      read('anime/components/anime-staff-list/anime-staff-list.astro')
    ).toContain('<MediaRow')
  })
})
