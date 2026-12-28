/**
 * The award panel: body and wins on top, category rows below.
 *
 * @module domains/people/__tests__/components/award-card
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getToggleClass } from '@people/components/award-cards/helpers'
import type { AwardGroup } from '@people/utils/awards'

const card = readFileSync(
  join(
    process.cwd(),
    'src/domains/people/components/award-cards/award-card.astro'
  ),
  'utf8'
)

const group = (categories: string[]): AwardGroup => ({
  title: 'Mainichi Film Award',
  kind: 'trophy',
  count: categories.length,
  wins: [],
  categories: categories.map((name) => ({ name, wins: [] })),
})

describe('award card', () => {
  it('counts the wins and folds the categories past the first', () => {
    expect(card).toContain("t('{count} wins', { count })")
    expect(card).toContain("t('+{count} more categories'")
    expect(card).not.toContain('border-border bg-surface-raised/40')
  })

  it('offers Read more when categories are folded', () => {
    expect(getToggleClass([group(['Best Director', 'Best Film'])])).toBe('')
    expect(getToggleClass([group(['Best Director'])])).toBeNull()
  })
})
