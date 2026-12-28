/**
 * Story, article and review cards on the shared card patterns.
 *
 * @module domains/news/__tests__/components/news-cards
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) =>
  readFileSync(join(process.cwd(), 'src', path), 'utf8')
const news = 'domains/news/components/'

describe('news card', () => {
  const card = read(`${news}news-card/news-card.astro`)

  it('draws both views on the shared row and tile', () => {
    expect(card).toContain('<CardRow')
    expect(card).toContain('<CardTile')
    expect(card).toContain('arrow')
    expect(card).not.toContain('cal-card')
  })

  it('keeps the date the client repaints and drops the standfirst', () => {
    expect(card).toContain('data-news-ago="long"')
    expect(card).not.toContain('standfirst')
  })

  it('leaves the date to the day column of the listing', () => {
    expect(card).toContain('isDated = true')
    expect(read(`${news}news-day/news-day.astro`)).toContain('isDated={false}')
  })
})

describe('article card', () => {
  const card = read(`${news}article-card/article-card.astro`)

  it('is a lead piece with pixel art and no panel', () => {
    expect(card).toContain('card-art')
    expect(card).toContain('In this story')
    expect(card).toContain('button-primary')
    expect(card).not.toContain('shadow-hard')
  })
})

describe('review row', () => {
  const row = read(`${news}review-list/review-row.astro`)

  it('is a card row that keeps the hooks of the review screen', () => {
    expect(row).toContain('card-row')
    expect(row).toContain('card-thumb')
    expect(row).toContain('data-review-row')
    expect(row).toContain("aria-current={isCurrent ? 'page' : undefined}")
    expect(row).toContain('IconArrowRight')
    expect(row).not.toContain('shadow-hard')
  })

  it('takes the current line from the shared row sheet', () => {
    expect(read('styles/card-row.css')).toContain('[aria-current="page"]')
  })
})
