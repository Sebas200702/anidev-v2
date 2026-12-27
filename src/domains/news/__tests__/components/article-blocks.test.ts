import { describe, expect, it } from 'vitest'
import { bodyNotes, bodyPieces } from '@news/components/article-body/blocks'
import type { NewsBlock } from '@news/types'

const p = (text: string): NewsBlock => ({ type: 'paragraph', text })

describe('bodyPieces', () => {
  it('puts images only between paragraphs', () => {
    const pieces = bodyPieces([p('1'), p('2'), p('3')], ['/a', '/b'])
    expect(pieces.map((x) => x.type)).toEqual([
      'paragraph',
      'paragraph',
      'image',
      'paragraph',
    ])
    expect(bodyPieces([p('1'), p('2')], ['/a'])).toHaveLength(2)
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
