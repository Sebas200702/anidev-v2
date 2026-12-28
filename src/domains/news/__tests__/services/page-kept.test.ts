/** What is kept of an article that was paid for, and what is cut from it. */
import './gate-mocks'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
import {
  authored,
  claim,
  authorNewsArticle,
  director,
  env,
  page,
  readSourcePages,
  repo,
  reset,
  state,
  supported,
  write,
} from './gate-fakes'

beforeEach(() => {
  reset()
  // What a person will review; `unattended.test.ts` has the other path.
  env.NEWS_AUTO_PUBLISH = 'false'
  vi.useFakeTimers({ toFake: ['Date'] })
})
afterEach(() => vi.useRealTimers())

/** A short template waits twice: after 1 h and 6 h, then it is stored. */
const composeToTheLast = async () => {
  const waited = []
  for (const hours of [2, 7]) {
    waited.push(await composeStory(7))
    vi.setSystemTime(Date.now() + hours * 3_600_000)
  }
  await composeStory(7)
  return waited
}

/** Without its last word nothing whole is left. */
const COPIED = 'It was told that the broadcast of the show is coming soon.'
const TOLD = supported.output.body[0].text
const WHO = 'Keiichiro Saito is the director.'
const codes = () => state.decided.map(({ code }) => code)
const stored = () => repo.insertDraft.mock.calls[0][1]

const answerWith = (
  output: Partial<typeof supported.output>,
  text?: string
) => {
  readSourcePages.mockResolvedValue({
    pages: [{ ...page, paragraphs: [...page.paragraphs, COPIED] }],
    isSuspicious: false,
  })
  const [part] = supported.output.body
  const body = text ? [{ ...part, text }] : supported.output.body
  authorNewsArticle.mockResolvedValue(
    authored([claim, director], { ...supported.output, body, ...output })
  )
}

describe('text that may not be stored', () => {
  it('is cut by the sentence', async () => {
    answerWith({}, `${WHO} ${TOLD} ${COPIED} ${WHO}`)
    await composeStory(7)

    expect(stored().composedBy).toBe('model')
    expect(stored().body[0]).toEqual({
      type: 'paragraph',
      text: `${WHO} ${TOLD} ${WHO}`,
    })
    expect(JSON.stringify(stored())).not.toContain('broadcast')
  })

  it('gives the headline and standfirst of the template', async () => {
    answerWith(
      { headline: COPIED, standfirst: COPIED },
      `${WHO} ${TOLD} ${WHO}`
    )
    await composeStory(7)

    expect(stored().composedBy).toBe('model')
    expect(stored().title).toContain('Frieren')
    expect(stored().standfirst).toContain('Frieren')
    expect(JSON.stringify(stored())).not.toContain('broadcast')
  })

  it('cuts a present role of the dead from headline and standfirst', async () => {
    const dead = 'Rumi Tanabe, the voice of Vera, died in April.'
    const lie = 'The season features a new voice for Vera, Rumi Tanabe.'
    answerWith({ headline: lie, standfirst: lie }, `${WHO} ${TOLD} ${WHO}`)
    readSourcePages.mockResolvedValue({
      pages: [{ ...page, paragraphs: [...page.paragraphs, dead] }],
      isSuspicious: false,
    })
    await composeStory(7)

    const { title, standfirst } = stored()
    expect(`${title} ${standfirst}`).not.toContain('Tanabe')
    expect(title).toContain('Frieren')
    expect(standfirst).toContain('Frieren')
  })

  it('never stores a season and year no page gives', async () => {
    const lie = 'The show will premiere in Fall 2019 on television.'
    answerWith({ standfirst: lie }, `${WHO} ${TOLD} ${WHO}`)
    await composeStory(7)

    expect(JSON.stringify(stored())).not.toContain('2019')
    expect(stored().standfirst).toContain('Frieren')
  })

  it.each([
    ['more than a third of the body', `${WHO} ${COPIED} ${COPIED} ${TOLD}`],
    ['all but one sentence', `${WHO} ${COPIED}`],
  ])('gives the plain template when it is %s', async (_, text) => {
    answerWith({}, text)
    const waited = await composeToTheLast()

    expect(waited).toMatchObject([{ reason: 'waiting' }, { reason: 'waiting' }])
    expect(repo.insertDraft).toHaveBeenCalledTimes(1)

    expect(stored().composedBy).toBe('template')
    expect(JSON.stringify(stored())).not.toContain('broadcast')
    expect(write).not.toHaveBeenCalled()
  })

  it('asks the next model once for an article thrown away', async () => {
    answerWith({}, `${WHO} ${COPIED}`)
    await composeStory(7)

    expect(authorNewsArticle).toHaveBeenCalledTimes(2)
    const [, , options] = authorNewsArticle.mock.calls[1]
    expect(options).toEqual({
      exclude: [expect.any(String)],
      rule: expect.any(String),
      maxAttempts: expect.any(Number),
    })
    expect(repo.insertDraft).not.toHaveBeenCalled()
  })

  it('leaves no unsupported doubt on that template', async () => {
    answerWith({}, `${WHO} ${COPIED}`)
    await composeToTheLast()

    expect(codes()).toContain('template')
    expect(codes()).not.toContain('unsupported')
  })
})

describe('a sentence that leans on a removed one', () => {
  it.each([
    ['of its paragraph', `${COPIED} It airs weekly.`],
    ['after a date cut too', `${COPIED} This was told. He said so.`],
  ])('falls with it: %s', async (_, cut) => {
    const some = [WHO, TOLD, WHO, TOLD, WHO, TOLD].join(' ')
    answerWith({}, `${some} ${cut} ${WHO}`)
    await composeStory(7)

    expect(stored().body[0]).toEqual({
      type: 'paragraph',
      text: `${some} ${WHO}`,
    })
  })
})

describe('an article with no verified main claim', () => {
  it.each([
    ['another claim verified', [{ ...claim, value: '2027-02-20' }, director]],
    ['nothing verified', [{ ...claim, value: '2027-02-20' }]],
  ])('is kept and never publishes itself: %s', async (_, claims) => {
    authorNewsArticle.mockResolvedValue(authored(claims))
    const result = await composeStory(7)

    expect(stored()).toMatchObject({
      composedBy: 'model',
      title: supported.output.headline,
    })
    expect(codes()).toContain('unconfirmed')
    expect(result).toMatchObject({ isPublished: false })
    expect(write).not.toHaveBeenCalled()
  })

  it('is not pruned: each doubt stands beside its sentence', async () => {
    const [part] = supported.output.body
    const unbacked = 'A sequel film was announced.'
    const text = `${WHO} ${TOLD} ${unbacked} ${WHO}`
    authorNewsArticle.mockResolvedValue(
      authored([{ ...claim, value: '2027-02-20' }, director], {
        ...supported.output,
        body: [{ ...part, text }],
      })
    )
    await composeStory(7)

    expect(JSON.stringify(stored().body)).toContain(unbacked)
    expect(state.decided).toContainEqual(
      expect.objectContaining({ code: 'unsupported', quote: unbacked })
    )
  })
})
