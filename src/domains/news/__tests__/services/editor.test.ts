/** Copied sentences are edited; what stays copied waits for a person. */
import './gate-mocks'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
import {
  authored,
  claim,
  authorNewsArticle,
  director,
  page,
  readSourcePages,
  repo,
  reset,
  edit,
  env,
  write,
  state,
  supported,
} from './gate-fakes'

beforeEach(() => {
  reset()
  env.NEWS_AUTO_PUBLISH = 'false'
  vi.useFakeTimers({ toFake: ['Date'] })
})
afterEach(() => vi.useRealTimers())

const OWN = [
  'Keiichiro Saito is the director.',
  'Sousou no Frieren keeps the elf mage at the center of its new season.',
  'Viewers of the earlier episodes will meet the same party of travelers.',
  'Its producers shared that detail through the official site of the series.',
  'The broadcast follows a journey that started many years ago.',
  'The schedule of that run is printed on the same site.',
]
const COPIED = [
  'On October 2 the show returns to television screens across the whole country.',
  'The staff said fans should look forward to seeing the journey continue soon.',
  'A visual was released that shows the heroes walking through a snowy forest.',
]
/** `soon` is gone before anybody is asked. */
const LASTING = COPIED.map((text) => text.replace(' soon', ''))
const LONG = [
  ...COPIED,
  'A second trailer was shown to the audience at the end of the event.',
]
const SAID = [
  'Television screens nationwide get the series back on October 2.',
  'According to nobody, staff invited the audience to await more travels.',
  'Snow and trees surround the walking heroes in newly shared art.',
]
const faithful = [
  SAID[0],
  'Staff invited the audience to await the continuation of those travels.',
  SAID[2],
]

const compose = async () => {
  readSourcePages.mockResolvedValue({
    pages: [{ ...page, paragraphs: [...page.paragraphs, ...COPIED] }],
    isSuspicious: false,
  })
  const [part] = supported.output.body
  const text = [...OWN, ...COPIED].join(' ')
  authorNewsArticle.mockResolvedValue(
    authored([claim, director], {
      ...supported.output,
      body: [{ ...part, text }],
    })
  )
  await composeStory(7)
}
const stored = () => repo.insertDraft.mock.calls[0][1]
const copied = () =>
  state.decided.flatMap(({ kind, quote }) => (kind === 'copied' ? [quote] : []))
const text = () => stored().body[0].text as string
const answer = (sentences: string[]) =>
  edit.mockResolvedValueOnce({
    ok: true,
    output: { sentences },
    requests: 1,
    model: 'openai/gpt-oss-20b',
    usage: {},
  })

describe('the editor', () => {
  it('are edited in one request, and the article is whole', async () => {
    answer(faithful)
    await compose()

    const asked = edit.mock.calls[0][0]
    expect(asked.map((p: { sentence: string }) => p.sentence)).toEqual(LASTING)
    expect(asked[0].reasons).toEqual([
      expect.stringMatching(/^copied from the page: "… the show returns/),
    ])
    expect(text()).toBe([...OWN, ...faithful].join(' '))
  })

  it('refuses an editing that changes a date, marks the copy and asks no second round', async () => {
    answer([
      faithful[0].replace('October 2', 'October 3'),
      ...faithful.slice(1),
    ])
    await compose()

    expect(text()).toBe([...OWN, COPIED[0], ...faithful.slice(1)].join(' '))
    expect(copied()).toEqual([COPIED[0]])
    // The big model had every problem at once.
    expect(edit).toHaveBeenCalledTimes(1)
    expect(edit.mock.calls[0][0]).toHaveLength(COPIED.length)
    expect(edit.mock.calls[0][1]).toMatchObject({ isRetry: true })
  })

  it('stay without an answer, marked, and nothing publishes', async () => {
    await compose()

    expect(stored().composedBy).toBe('model')
    const kept = LASTING
    expect(text()).toBe([...OWN, ...kept].join(' '))
    expect(copied()).toEqual(kept)
    expect(write).not.toHaveBeenCalled()
    expect(authorNewsArticle).toHaveBeenCalledTimes(1)
  })

  it('asks the next author when a large part is copied', async () => {
    readSourcePages.mockResolvedValue({
      pages: [{ ...page, paragraphs: [...page.paragraphs, ...LONG] }],
      isSuspicious: false,
    })
    const [part] = supported.output.body
    const written = (body: string[], model = 'openai/gpt-oss-120b') => ({
      ...authored([claim, director], {
        ...supported.output,
        body: [{ ...part, text: body.join(' ') }],
      }),
      model,
    })
    const mistral = '@cf/mistralai/mistral-small-3.1-24b-instruct'
    authorNewsArticle
      .mockResolvedValueOnce(written([OWN[0], ...LONG]))
      .mockResolvedValueOnce(written(OWN, mistral))
    await composeStory(7)

    expect(authorNewsArticle).toHaveBeenCalledTimes(2)
    expect(authorNewsArticle.mock.calls[1][2]).toMatchObject({
      exclude: ['openai/gpt-oss-120b'],
      rule: expect.stringContaining('4 of its sentences'),
    })
    expect(text()).toBe(OWN.join(' '))
  })

  it('gets a sentence that lost who says it, with that phrase', async () => {
    const said = 'According to the site, the sequel opens with two episodes.'
    const firm = 'The sequel opens with two episodes back to back.'
    const fixed =
      'According to the site, two episodes back to back open the sequel.'
    readSourcePages.mockResolvedValue({
      pages: [{ ...page, paragraphs: [...page.paragraphs, said] }],
      isSuspicious: false,
    })
    const [part] = supported.output.body
    authorNewsArticle.mockResolvedValue(
      authored([claim, director], {
        ...supported.output,
        body: [{ ...part, text: `${OWN[1]} ${firm}` }],
      })
    )
    answer([fixed])
    await composeStory(7)

    const [[problem]] = edit.mock.calls[0]
    expect(problem.facts).toContain('According to the site')
    expect(text()).toBe(`${OWN[1]} ${fixed}`)
  })

  /** One page headline and paragraph more, and a draft that uses them. */
  const composed = async (over: object, more: string, headline?: string) => {
    const [first, ...rest] = page.paragraphs
    readSourcePages.mockResolvedValue({
      pages: [{ ...page, paragraphs: [headline ?? first, ...rest, more] }],
      isSuspicious: false,
    })
    authorNewsArticle.mockResolvedValue(
      authored([claim, director], { ...supported.output, ...over })
    )
    await composeStory(7)
  }
  const bodyOf = (last: string) => {
    const [part] = supported.output.body
    return { body: [{ ...part, text: [...OWN, last].join(' ') }] }
  }

  it('is asked to name the work a first paragraph never names', async () => {
    const [part] = supported.output.body
    const nameless = 'The adaptation of the property keeps its director.'
    authorNewsArticle.mockResolvedValue(
      authored([claim, director], {
        ...supported.output,
        body: [{ ...part, text: `${nameless} ${OWN[0]}` }],
      })
    )
    const named =
      'The Sousou no Frieren adaptation of the property keeps its director.'
    answer([named])
    await composeStory(7)

    const [[problem]] = edit.mock.calls[0]
    expect(problem.sentence).toBe(nameless)
    expect(problem.reasons).toEqual([expect.stringContaining('name the work')])
    expect(problem.facts).toContain('The work is Sousou no Frieren')
    expect(text()).toBe(`${named} ${OWN[0]}`)
  })

  it('drops a time phrase by code, and no date takes its place', async () => {
    const line = 'The earlier season is currently streaming on two services.'
    await composed(bodyOf(line), 'Two services stream the earlier season now.')

    expect(JSON.stringify(edit.mock.calls)).not.toContain('currently')
    expect(text()).toContain('The earlier season is streaming on two services.')
  })

  it('refuses a date the editor takes from another fact', async () => {
    const line = 'A special event for the show is coming soon.'
    const page = 'A special event for the show comes to theaters.'
    answer(['A special event for the show comes to theaters on October 2.'])
    await composed(bodyOf(line), page)

    expect(edit.mock.calls[0][0][0]).toMatchObject({
      reasons: [expect.stringContaining('add no date')],
      facts: [],
    })
    expect(text()).toContain(line)
    expect(text()).not.toContain('October')
    expect(state.decided).toContainEqual(
      expect.objectContaining({ code: 'flag', kind: 'time', quote: line })
    )
  })

  const THEIRS = 'Sousou no Frieren Anime Streams Main Promotional Video'
  it('writes a copied headline again, without a full stop', async () => {
    answer(['A new video of Sousou no Frieren is out.'])
    await composed({ headline: `${THEIRS}.` }, 'A video is out.', THEIRS)

    const [[problem]] = edit.mock.calls[0]
    expect(problem.reasons[0]).toContain('copied from the page, its headline')
    expect(stored().title).toBe('A new video of Sousou no Frieren is out')
  })

  it('never keeps the headline of an outlet', async () => {
    answer([THEIRS])
    await composed({ headline: THEIRS }, 'A video is out.', THEIRS)

    expect(stored().title).not.toBe(THEIRS)
    expect(stored().title).toBeTruthy()
  })

  it('asks nothing when nothing is wrong', async () => {
    await composeStory(7)

    expect(edit).not.toHaveBeenCalled()
  })
})
