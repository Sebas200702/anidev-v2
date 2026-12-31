/** The places the author cites never reach the text. */
import { describe, expect, it } from 'vitest'
import { toModelDraft } from '@news/mappers/news-draft'
import { buildStoryInput } from '@news/utils/story-input'
import { material } from '@news/__tests__/utils/story-material'

const story = buildStoryInput(material())
const written = {
  headline: 'Sousou no Frieren sets a date (S1P2)',
  standfirst: 'No exact chapter date was given [S1P2].',
  body: [
    {
      subheading: 'Where to watch (S1P2; S1P3)',
      text: 'It is on Netflix. (S1P7) It airs (S1P2, C1). The (C99) drive stays.',
      factIds: [],
    },
  ],
}

describe('a place mark left in the text', () => {
  it('is removed, with no flag for it', () => {
    const places = new Set(['S1P2', 'C1'])
    const draft = toModelDraft(story, written, undefined, places)

    expect(draft.title).toBe('Sousou no Frieren sets a date')
    expect(draft.standfirst).toBe('No exact chapter date was given.')
    expect(draft.body.map((block) => 'text' in block && block.text)).toEqual([
      'Where to watch',
      'It is on Netflix. It airs. The (C99) drive stays.',
    ])
    const flagged = draft.checkFlags.map(({ text }) => text).join()
    expect(flagged).not.toMatch(/S\dP\d|C1\b/)
  })
})
