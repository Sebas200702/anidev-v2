/**
 * The continue card: a tile for episodes, a row for chapters, neutral progress.
 *
 * @module shared/__tests__/components/continue-card
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) =>
  readFileSync(join(process.cwd(), 'src/shared/components', path), 'utf8')
const card = read('continue-card/continue-card.astro')
const art = read('continue-card/continue-art.astro')
const markup = card + art

describe('continue card', () => {
  it('draws a chapter tile as the whole cover with its book spine', () => {
    for (const name of ['card-vol', 'card-spine', 'continue-book'])
      expect(markup).toContain(name)
    expect(markup).toContain("'object-contain'")
    expect(markup).toContain('data-continue-label')
    expect(markup).toContain('data-continue-detail')
  })

  it('gives both kinds of the mixed rail one art height', () => {
    const css = readFileSync(
      join(process.cwd(), 'src/styles/card-patterns.css'),
      'utf8'
    )

    expect(css).toContain('[data-continue-rail="all"]')
    expect(css).toContain('--continue-art: 9.375rem')
    expect(css).toContain('--continue-art: 11.25rem')
  })

  it('shows the remove button on touch and on keyboard focus', () => {
    expect(card).toContain('[@media(hover:none)]:opacity-100')
    expect(card).toContain('group-focus-within/continue:opacity-100')
  })

  it('draws a tile, and a row for a list of chapters alone', () => {
    for (const name of ['card-tile', 'card-art', 'card-wide', 'card-chip'])
      expect(markup).toContain(name)
    for (const name of ['card-row', 'card-thumb card-thumb-book'])
      expect(markup).toContain(name)
    expect(markup).not.toContain('shadow-hard')
  })

  it('keeps every hook the continue shelf fills', () => {
    for (const hook of [
      'card',
      'link',
      'image',
      'title',
      'meta',
      'duration',
      'dismiss',
    ])
      expect(markup).toContain(`data-continue-${hook}`)
  })

  it('keeps the remove button beside the link, 44px on phone', () => {
    expect(card.indexOf('</a>')).toBeLessThan(card.indexOf('<button'))
    expect(card).toContain('size-11')
    expect(card).toContain('md:size-8')
  })

  it('shows neutral progress', () => {
    const bar = read('progress-bar/progress-bar.astro')

    expect(bar).not.toContain('bg-brand')
    expect(bar).toContain('data-progress-fill')
  })
})
