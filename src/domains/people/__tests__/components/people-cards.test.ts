/**
 * The people cards on the shared tile and row.
 *
 * @module domains/people/__tests__/components/people-cards
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getCreditLines } from '@people/components/credit-row/helpers'

const read = (path: string) =>
  readFileSync(join(process.cwd(), 'src', path), 'utf8')

describe('getCreditLines', () => {
  it('puts the first position beside the year and the rest below', () => {
    expect(
      getCreditLines({
        positions: ['Theme Song, Performance'],
        year: 2026,
      })
    ).toEqual({
      head: 'Theme Song · 2026',
      rest: 'Performance',
      all: 'Theme Song · Performance · 2026',
    })
    expect(getCreditLines({ positions: [], year: null })).toEqual({
      head: '',
      rest: '',
      all: '',
    })
  })
})

describe('people cards', () => {
  it('draws the person card on the shared tile, with no badge or zoom', () => {
    const card = read('shared/components/portrait-card/portrait-card.astro')

    expect(card).toContain('<CardTile')
    expect(card).toContain('<CardNoImage />')
    expect(card).not.toMatch(/bg-editorial-accent|scale-105/)
  })

  it('draws role, work and credit cards on the shared tile and row', () => {
    for (const file of [
      'domains/people/components/role-card/role-card.astro',
      'domains/people/components/work-card/work-card.astro',
      'domains/people/components/credit-card/credit-card.astro',
    ]) {
      expect(read(file)).toContain('<CardTile')
      expect(read(file)).not.toContain('bg-editorial-accent')
    }
    expect(
      read('domains/people/components/credit-row/credit-row.astro')
    ).toContain('<CardRow')
  })
})
