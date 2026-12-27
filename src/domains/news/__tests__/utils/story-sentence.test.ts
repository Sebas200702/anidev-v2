/** The news in one sentence, as the writer and the plain template get it. */
import { describe, expect, it } from 'vitest'
import { signal } from '@news/__tests__/utils/story-material'
import { templateDraft } from '@news/utils/news-template'
import { buildStoryInput } from '@news/utils/story-input'

const facts = (over: object) => ({
  language: 'en',
  labelled: true,
  ...over,
})
describe('the main claim', () => {
  const read = (over: object) =>
    buildStoryInput({
      type: 'announcement',
      entries: [],
      signals: [signal({ facts: facts(over) })],
    }).main.isFound

  it.each<[string, object, boolean]>([
    ['no event (an old signal)', { dates: ['2027'] }, false],
    ['a new title without the name', { events: ['new-title'] }, false],
    [
      'a new title',
      { events: ['new-title', 'trailer'], eventName: 'Foo F' },
      true,
    ],
    ['cast without names', { events: ['cast'] }, false],
    ['a premiere without its date', { events: ['premiere'] }, false],
    ['a new season', { events: ['new-season'], eventSeason: '3' }, true],
  ])('%s', (_name, over, expected) => {
    expect(read({ eventWork: 'Foo', ...over })).toBe(expected)
  })

  it('tells the writer the news, its subject and the announcer', () => {
    const { input } = buildStoryInput({
      type: 'announcement',
      entries: [],
      signals: [
        signal({
          sourceName: 'MyAnimeList',
          facts: facts({
            events: ['new-season'],
            eventWork: 'Foo',
            eventSeason: '2',
            announcedBy: 'Good Smile Company',
          }),
        }),
      ],
    })
    const texts = input.facts.map((fact) => fact.text)
    expect(texts).toContain('The news: Season 2 of Foo was announced.')
    expect(texts).toContain('Announced by: Good Smile Company.')
    expect(JSON.stringify(input)).not.toContain('MyAnimeList')
  })

  it('keeps the news in the plain template', () => {
    const built = buildStoryInput({
      type: 'announcement',
      entries: [],
      signals: [
        signal({
          facts: facts({
            events: ['new-title'],
            eventWork: 'Foo',
            eventName: 'Foo F',
          }),
        }),
      ],
    })
    expect(templateDraft(built)?.body[0]).toMatchObject({
      text: 'Foo will be titled "Foo F".',
    })
  })
})
