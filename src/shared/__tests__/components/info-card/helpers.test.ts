import { describe, expect, it } from 'vitest'
import { pruneGroups, toWords } from '@components/info-card/helpers'
import { getInfoRowIcon } from '@components/entity-page/helpers'

describe('pruneGroups', () => {
  it('drops blank facts, words, cards and figures, then empty groups', () => {
    const groups = pruneGroups([
      {
        title: 'Audience',
        blocks: [{ kind: 'figure', value: '', caption: 'x' }],
      },
      { title: 'Genres', blocks: [{ kind: 'words', words: [] }] },
      { title: 'Based on', blocks: [{ kind: 'cards', cards: [] }] },
      {
        title: 'Details',
        blocks: [
          {
            kind: 'facts',
            facts: [
              { label: 'Born', value: ' ' },
              { label: 'Country', value: 'Japan' },
            ],
          },
          { kind: 'stats', stats: [{ label: 'Favorites', value: '' }] },
        ],
      },
    ])
    expect(groups).toEqual([
      {
        title: 'Details',
        blocks: [
          { kind: 'facts', facts: [{ label: 'Country', value: 'Japan' }] },
        ],
      },
    ])
  })
})

describe('toWords', () => {
  it('turns names into words and skips blanks and repeats', () => {
    expect(toWords(['Soldier', '', 'Soldier', 'Thug'])).toEqual([
      { name: 'Soldier' },
      { name: 'Thug' },
    ])
  })
})

describe('information card icons', () => {
  it('gives every board title its own glyph', () => {
    const fallback = getInfoRowIcon('zzz')
    const titles = [
      'Audience',
      'Based on',
      'Made by',
      'Adapted into',
      'Origin',
      'Dubbed in',
      'Known for',
      'Top series',
      'Links',
      'Popularity',
      'Rating',
      'Aired',
      'Episodes',
      'Chapters',
      'English',
      'Japanese',
      'Producers',
      'Licensed by',
    ]
    for (const title of titles)
      expect(getInfoRowIcon(title), title).not.toBe(fallback)
  })
})
