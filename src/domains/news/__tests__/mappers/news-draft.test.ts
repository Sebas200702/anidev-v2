import { describe, expect, it } from 'vitest'
import { toModelDraft } from '@news/mappers/news-draft'
import { buildStoryInput } from '@news/utils/story-input'
import {
  animeEntry,
  material,
  signal,
} from '@news/__tests__/utils/story-material'

const article = {
  headline: 'Frieren returns',
  standfirst: 'A date is set.',
  body: [
    { subheading: null, text: 'It airs on January 15, 2027.', factIds: ['f1'] },
    { subheading: 'Staff', text: 'It has 99 episodes.', factIds: ['f2'] },
  ],
}

describe('toModelDraft', () => {
  it('stores typed blocks and points each warning at its block', () => {
    const story = buildStoryInput(material())
    const draft = toModelDraft(story, article)

    expect(draft.title).toBe('Frieren returns')
    expect(draft.body).toEqual([
      { type: 'paragraph', text: 'It airs on January 15, 2027.' },
      { type: 'heading', text: 'Staff' },
      { type: 'paragraph', text: 'It has 99 episodes.' },
    ])
    expect(draft.checkFlags).toContainEqual({
      kind: 'number',
      text: '99',
      block: 2,
    })
  })

  it('adds the trailer, the songs of a music story and the conflicts', () => {
    const facts = {
      labelled: true,
      trailerUrl: 'https://www.youtube.com/watch?v=abcDEF_-123',
      events: ['trailer'],
      eventWork: 'Sousou no Frieren',
      dated: ['premiere|2027-01-15|Sousou no Frieren'],
    }
    const story = buildStoryInput(
      material({
        type: 'music',
        entries: [animeEntry({ isMain: true })],
        signals: [
          signal({ facts }),
          signal({
            sourceName: 'MyAnimeList',
            facts: {
              labelled: true,
              dated: ['premiere|2027-04-02|Sousou no Frieren'],
            },
          }),
        ],
      })
    )
    const draft = toModelDraft(story, article)

    expect(draft.body.map((b) => b.type)).toEqual([
      'paragraph',
      'trailer',
      'heading',
      'paragraph',
      'catalog',
    ])
    expect(draft.checkFlags).toContainEqual(
      expect.objectContaining({ kind: 'source-conflict', block: null })
    )
    expect(draft.checkFlags).toContainEqual(
      expect.objectContaining({ kind: 'number', block: 3 })
    )
  })
})
