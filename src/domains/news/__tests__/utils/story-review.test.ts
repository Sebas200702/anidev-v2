/** Findings of the review of the richer facts. */
import { describe, expect, it } from 'vitest'
import { newsDoubts } from '@news/utils/news-doubts'
import { buildStoryInput, hasKeyFact } from '@news/utils/story-input'
import { material, signal } from './story-material'

const news = (dated: string[], sourceName = 'Anime News Network') =>
  signal({
    sourceName,
    facts: { events: ['premiere'], eventWork: 'Foo', dated },
  })
const built = (...signals: ReturnType<typeof signal>[]) =>
  buildStoryInput(material({ signals }))

describe('story input after the review', () => {
  it('sends no headline of a source to a model', () => {
    const { input } = built(
      signal({ title: 'Zebra quartz headline', facts: { language: 'en' } })
    )

    expect(JSON.stringify(input)).not.toMatch(/zebra|headline/i)
  })

  it.each([
    [[news(['premiere|--04-02|Foo']), news(['broadcast|--04-09|Foo'], 'MAL')]],
    [[news(['premiere|--04-02|Foo', 'broadcast|--04-09|Foo'])]],
    [[news(['premiere|--04-02|Foo', 'premiere|--04-09|Foo'])]],
    [[news(['film|--04-02|Foo']), news(['film|--04-09|Foo'])]],
  ])('takes neither of two start dates (%#)', (signals) => {
    const story = built(...signals)

    expect(story.dates).toEqual([])
    expect(story.conflicts.join(' ')).toMatch(/April 2.*April 9/)
  })

  it('keeps one day told as premiere and broadcast, and two volumes', () => {
    const same = built(news(['premiere|--04-02|Foo', 'broadcast|--04-02|Foo']))
    const books = built(
      news(['release|--04-02|Foo volume 1', 'release|--05-02|Foo volume 2'])
    )

    expect([same.dates.length, same.conflicts]).toEqual([2, []])
    expect([books.dates.length, books.conflicts]).toEqual([2, []])
  })

  it('reads a signal stored before the richer facts', () => {
    const story = built(
      signal({
        facts: {
          language: 'en',
          events: ['premiere'],
          eventWork: 'Foo',
          dated: ['premiere|2027-01-15|Foo'],
        },
      })
    )

    expect(hasKeyFact(story)).toBe(true)
    expect(story.input.facts.map((f) => f.text)).toContain(
      'Premiere date (Foo): January 15, 2027.'
    )
    expect(hasKeyFact(built(signal({ facts: { language: 'en' } })))).toBe(false)
  })

  it('always holds a merged event with studio business', () => {
    const doubts = newsDoubts({
      draft: {
        title: 'T',
        standfirst: 'S',
        body: [
          { type: 'paragraph', text: 'P' },
          { type: 'artwork', mediaId: 1, place: 'opening' },
        ],
        composedBy: 'model',
        checkFlags: [],
      },
      type: 'announcement',
      events: ['new-anime', 'business'],
      language: 'en',
      hasSureMain: true,
      isAdult: false,
      headlineOnly: [],
      reading: { status: 'read', findings: [] },
      isStillShown: true,
      hasFailed: false,
      isAutoOn: true,
      publishedToday: 0,
    })

    expect(doubts).toEqual([{ code: 'type' }])
  })
})
