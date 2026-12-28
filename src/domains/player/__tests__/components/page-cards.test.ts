/**
 * The cards under the player: no box around the work, and previous / next as
 * neutral rows (board `Cards-final-3`).
 *
 * @module domains/player/__tests__/components/page-cards
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const path = (file: string) =>
  join(process.cwd(), 'src/domains/player/components', file)
const read = (file: string) => readFileSync(path(file), 'utf8')

describe('parent entity card', () => {
  it('draws one unboxed layout with large pixel art', () => {
    const row = read('parent-entity-card/entity-row.astro')
    expect(row).not.toContain('bg-surface-raised')
    expect(row).not.toContain('border-2')
    expect(row).toContain('card-vol')
    expect(read('parent-entity-card/entity-poster.astro')).toContain('card-art')
    expect(existsSync(path('parent-entity-card/anime-entity.astro'))).toBe(
      false
    )
  })
})

describe('nav card', () => {
  it('puts the title above the label and drops the box', () => {
    const card = read('item-context/nav-card.astro')
    expect(card).not.toContain('border-2')
    expect(card.indexOf('data-nav-title')).toBeLessThan(
      card.indexOf('data-nav-label')
    )
    expect(card).toContain('data-nav-empty')
  })
})
