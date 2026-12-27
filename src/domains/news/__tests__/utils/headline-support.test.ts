import { checkNewsDraft } from '@ai/agents/news-writer/check-draft'
import { describe, expect, it } from 'vitest'
import { material, signal } from '@news/__tests__/utils/story-material'
import type { NewsDraft } from '@news/types'
import { headlineDoubts } from '@news/utils/headline-support'
import { buildStoryInput } from '@news/utils/story-input'

const built = buildStoryInput(
  material({
    signals: [
      signal({
        title:
          'Sousou no Frieren season 3 on March 3, 2027 with Hayao Miyazaki',
      }),
    ],
  })
)
const found = (text: string) =>
  headlineDoubts(built, {
    title: 'Frieren news',
    standfirst: 'A short summary.',
    body: [{ type: 'paragraph', text }],
  } as NewsDraft)

/** What the draft check flags, the headline being no fact any more. */
const unsupported = (story: ReturnType<typeof buildStoryInput>, text: string) =>
  checkNewsDraft(story.input, {
    headline: 'News',
    standfirst: 'A summary.',
    body: [{ subheading: null, text, factIds: [] }],
  }).map((flag) => flag.text)

describe('headlineDoubts', () => {
  it.each([
    ['date', 'It premieres on March 3, 2027.', 'March 3, 2027'],
    ['number', 'This is season 3 of the show.', '3'],
    ['name', 'The film involves Hayao Miyazaki.', 'Hayao Miyazaki'],
  ])('flags a %s only the headline gave', (_, text, quote) => {
    expect(unsupported(built, text)).toContain(quote)
  })

  it.each([
    'It airs on January 15, 2027.',
    'Keiichiro Saito directs Sousou no Frieren.',
  ])('accepts what facts or the catalog give: "%s"', (text) => {
    expect(found(text)).toEqual([])
  })

  it('leaves what nothing supports to the check flags', () => {
    expect(found('It has 99 episodes.')).toEqual([])
  })
})
