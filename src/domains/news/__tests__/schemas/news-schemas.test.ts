import { describe, expect, it } from 'vitest'
import {
  newsBodySchema,
  newsFactsSchema,
  newsListFiltersSchema,
} from '@news/schemas'

describe('news body', () => {
  it('accepts typed blocks', () => {
    const body = [
      { type: 'paragraph', text: 'Season 2 airs in 2027.' },
      { type: 'heading', text: 'Cast' },
      { type: 'list', items: ['A', 'B'] },
      { type: 'catalog', section: 'cast' },
      { type: 'trailer', youtubeId: 'dQw4w9WgXcQ' },
    ]
    expect(newsBodySchema.parse(body)).toEqual(body)
  })

  it.each([
    [[{ type: 'paragraph', text: '<b>bold</b>' }]],
    [[{ type: 'list', items: ['</p>'] }]],
    [[{ type: 'html', html: 'x' }]],
    [[{ type: 'quote', text: 'x' }]],
    [[]],
    ['<p>x</p>'],
  ])('rejects %j', (body) => {
    expect(newsBodySchema.safeParse(body).success).toBe(false)
  })

  it('keeps a lone less-than sign as text', () => {
    const body = [{ type: 'paragraph', text: 'Under 3 < 4.' }]
    expect(newsBodySchema.safeParse(body).success).toBe(true)
  })
})

describe('news facts', () => {
  it('accepts scalar and list facts', () => {
    const facts = { season: 2, date: '2027-01-05', cast: ['A'], tv: true }
    expect(newsFactsSchema.parse(facts)).toEqual(facts)
  })

  it.each([[[]], [{ a: { b: 1 } }], [{ a: 'x'.repeat(501) }]])(
    'rejects %j',
    (facts) => {
      expect(newsFactsSchema.safeParse(facts).success).toBe(false)
    }
  )
})

describe('news list filters', () => {
  it('defaults page, limit and language', () => {
    expect(newsListFiltersSchema.parse({})).toEqual({
      page: 1,
      limit: 12,
      language: 'en',
    })
  })

  it('needs both halves of an entity filter', () => {
    for (const half of [{ entityType: 'anime' }, { entityId: 1 }]) {
      expect(newsListFiltersSchema.safeParse(half).success).toBe(false)
    }
  })

  it('rejects an unknown story type', () => {
    expect(newsListFiltersSchema.safeParse({ type: 'x' }).success).toBe(false)
  })
})
