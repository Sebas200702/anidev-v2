/** One thing is told once, and a video is called what its source calls it. */
import { describe, expect, it, vi } from 'vitest'
import { NEWS_WRITER_INSTRUCTIONS } from '@ai/agents/news-writer/prompt'
import { toModelDraft } from '@news/mappers/news-draft'
import { newsContentSchema } from '@news/schemas/news-editor-schema'
import { factsMark, isSameFacts, WRITING_VERSION } from '@news/utils/facts-mark'
import { templateDraft } from '@news/utils/news-template'
import { buildStoryInput } from '@news/utils/story-input'
import { material, signal } from './story-material'

vi.mock('@config/env', () => ({ env: {} }))

const story = (title: string, facts: object = {}) =>
  buildStoryInput(
    material({
      entries: [],
      signals: [
        signal({
          title,
          facts: {
            labelled: true,
            events: ['trailer'],
            eventWork: 'Foo',
            ...facts,
          },
        }),
      ],
    })
  )

describe('a video', () => {
  it.each([
    ['Foo Anime Reveals 2nd Trailer', 'Foo gets a new trailer'],
    ['Foo Teaser Trailer Revealed', 'Foo gets a new trailer'],
    ['Foo Main Promotional Video', 'Foo gets a new promotional video'],
    ['Foo Anime Streams New PV', 'Foo gets a new promotional video'],
    ['Foo Teaser Features Emi Oka', 'Foo gets a new teaser'],
    ['Foo Anime Posts 3rd Video', 'Foo gets a new video'],
    ['Foo presenta su tráiler', 'Foo gets a new trailer'],
  ])('of "%s" is told as "%s"', (headline, told) => {
    expect(templateDraft(story(headline))?.title).toBe(told)
  })
})

describe('the headline', () => {
  it('is not said again by the plain draft', () => {
    const draft = templateDraft(story('Foo Trailer'))
    expect(draft).toMatchObject({
      standfirst: '',
      body: [{ text: 'Reported by Anime News Network.' }],
    })
  })

  it('is followed by what else is new', () => {
    const songs = ['Sou|Dear You|opening', 'Mono|Night|ending']
    const draft = templateDraft(story('Foo Trailer', { songs }))
    expect(draft?.standfirst).toBe(
      'Sou performs "Dear You", the opening theme song of Foo.'
    )
    expect(draft?.body[0]).toMatchObject({
      text: 'Mono performs "Night", the ending theme song of Foo.',
    })
  })

  it('is not said again by the draft of a model', () => {
    const written = (standfirst: string, text: string) =>
      toModelDraft(story('Foo Trailer'), {
        headline: 'Foo gets a new trailer',
        standfirst,
        body: [{ subheading: null, text, factIds: [] }],
      })
    const said = written(
      'Foo gets a new trailer.',
      'The Foo gets a new trailer. It shows Vera.'
    )
    expect(said.standfirst).toBe('')
    expect(said.body[0]).toMatchObject({ text: 'It shows Vera.' })
    const more = written(
      'Foo gets a new trailer with Vera.',
      'Foo gets a trailer.'
    )
    expect(more.standfirst).toContain('Vera')
    expect(more.body[0]).toMatchObject({ text: 'Foo gets a trailer.' })
  })

  it('may stand without a summary in the editor', () => {
    expect(newsContentSchema.shape.standfirst.safeParse('').success).toBe(true)
  })
})

describe('the instructions of the writer', () => {
  it('ask for what the plain draft does', () => {
    expect(NEWS_WRITER_INSTRUCTIONS).not.toMatch(/was previously announced as/)
    for (const rule of [
      'at most three names',
      '"joins", "stars" or "performs"',
      'died',
      'must never repeat the headline',
      '"X gets a new trailer"',
    ])
      expect(NEWS_WRITER_INSTRUCTIONS).toContain(rule)
  })
})

describe('the mark of a draft', () => {
  const mark = factsMark([signal()])
  const hash = mark.split(':')[1]

  it('changes with how we write, not what the sources say', () => {
    expect(mark).toBe(`${WRITING_VERSION}:${hash}`)
    expect(isSameFacts(mark, hash)).toBe(true)
    expect(isSameFacts(mark, 'w1:other')).toBe(false)
  })

  it('is not moved by the word for a video', () => {
    expect(factsMark([signal({ title: 'Foo PV' })])).toBe(mark)
  })
})
