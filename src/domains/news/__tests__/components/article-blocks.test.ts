import { describe, expect, it } from 'vitest'
import { bodyNotes, bodyPieces } from '@news/components/article-body/blocks'
import type { NewsBlock } from '@news/types'

const p = (text: string): NewsBlock => ({ type: 'paragraph', text })

describe('bodyPieces', () => {
  const types = (count: number, images: string[]) =>
    bodyPieces(
      Array.from({ length: count }, (_, i) => p(String(i))),
      images
    ).map((x) => x.type[0])

  it('shows every chosen image, between paragraphs when there is room', () => {
    expect(types(4, ['/a'])).toEqual(['p', 'p', 'i', 'p', 'p'])
    expect(types(3, ['/a', '/b'])).toEqual(['p', 'i', 'p', 'i', 'p'])
    expect(types(1, ['/a'])).toEqual(['p', 'i'])
    expect(types(3, [])).toEqual(['p', 'p', 'p'])
  })

  it('keeps one trailer and drops catalog blocks and notes', () => {
    const body: NewsBlock[] = [
      { type: 'trailer', youtubeId: 'abcdefghijk' },
      { type: 'trailer', youtubeId: 'lmnopqrstuv' },
      { type: 'catalog', section: 'cast' },
      { type: 'note', text: 'Mine.' },
    ]
    expect(bodyPieces(body, [])).toEqual([body[0]])
    expect(bodyNotes(body)).toEqual(['Mine.'])
  })
})

describe('catalog blocks', () => {
  const body: NewsBlock[] = [
    { type: 'catalog', section: 'cast' },
    { type: 'catalog', section: 'staff' },
    { type: 'catalog', section: 'cast' },
  ]

  it('show once, and only with data', () => {
    const rows = [{ name: 'A', thumb: 'portrait' as const }]
    expect(bodyPieces(body, [], { cast: { rows } })).toEqual([
      { type: 'section', title: 'Main cast', from: 0, rows },
    ])
  })
})
