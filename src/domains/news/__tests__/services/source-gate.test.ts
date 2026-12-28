import './gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { composeStory } from '@news/services/composer'
import {
  answers,
  authored,
  authorNewsArticle,
  claim,
  director,
  env,
  page,
  reading,
  readSourcePages,
  repo,
  reset,
  state,
  supported,
  write,
} from './gate-fakes'

beforeEach(reset)
const codes = () => state.decided.map(({ code }) => code)

describe('the gate of a story read on its pages', () => {
  it('takes the article of the reading, and keeps no page text', async () => {
    const secret = 'Kenta Ueda said a sentence of the page.'
    readSourcePages.mockResolvedValue({
      pages: [{ ...page, paragraphs: [...page.paragraphs, secret] }],
      isSuspicious: false,
    })
    await composeStory(7)

    expect(authorNewsArticle).toHaveBeenCalledOnce()
    expect(write).not.toHaveBeenCalled()
    expect(repo.insertDraft.mock.calls[0][1]).toMatchObject({
      title: supported.output.headline,
      modelName: 'groq/openai/gpt-oss-120b',
    })
    expect(JSON.stringify(repo.insertDraft.mock.calls)).not.toMatch(
      /Kenta|will premiere on/
    )
    expect(reading.mock.calls[0][0].sources).toContain(`P3 ${secret}`)
  })

  it('holds when the second reader disagrees', async () => {
    reading.mockImplementation(answers(1))
    expect(await composeStory(7)).toMatchObject({ reason: 'waiting' })
    expect(repo.insertDraft).not.toHaveBeenCalled()
  })

  it.each([
    ['without an event', { labelled: true }],
    [
      'whose value nobody gives',
      { labelled: true, events: ['cast'], eventWork: 'Sousou no Frieren' },
    ],
  ])('leaves a story %s out, with no model', async (_, facts) => {
    state.facts = facts
    expect(await composeStory(7)).toMatchObject({ reason: 'too-few-facts' })
    for (const call of [readSourcePages, authorNewsArticle]) {
      expect(call).not.toHaveBeenCalled()
    }
    expect(write).not.toHaveBeenCalled()
    expect(reading).not.toHaveBeenCalled()
    expect(repo.insertDraft).not.toHaveBeenCalled()
  })

  it('holds a main claim that its quote does not give', async () => {
    env.NEWS_AUTO_PUBLISH = 'false'
    const wrong = { ...claim, value: '2027-02-20' }
    const more = `${page.paragraphs[1]} Its studio is Madhouse.`
    const paragraphs = [page.paragraphs[0], more]
    readSourcePages.mockResolvedValue({ pages: [{ ...page, paragraphs }] })
    const studio = {
      ...director,
      kind: 'studio' as const,
      value: 'Madhouse',
      extras: {},
      quote: 'Its studio is Madhouse',
    }
    authorNewsArticle.mockResolvedValue(authored([wrong, director, studio]))
    await composeStory(7)
    expect(codes()).toContain('unconfirmed')
    // Whatever is asked, it is about the sentences a reader may clear alone.
    for (const [asked] of reading.mock.calls) {
      expect(asked.marked).toHaveLength(asked.sentences.length)
    }
    expect(write).not.toHaveBeenCalled()
    // The article was paid for: it is kept for a person.
    expect(repo.insertDraft.mock.calls[0][1].composedBy).toBe('model')
  })

  it('tells the checker which model wrote the draft', async () => {
    await composeStory(7)
    expect(reading.mock.calls[0][1]).toEqual({
      writerProvider: 'groq',
      writerModel: 'openai/gpt-oss-120b',
      editorModels: [],
      firstReader: undefined,
      maxAttempts: 9,
    })
    // The second one is told who the first was.
    expect(reading.mock.calls[1][1]).toMatchObject({
      firstReader: 'gemini-3.5-flash-lite',
    })
  })

  it('drops a sentence telling an event no claim backs', async () => {
    const [body] = supported.output.body
    const told = `${body.text} Keiichiro Saito is the director. ${body.text}`
    authorNewsArticle.mockResolvedValue(
      authored([claim, director], {
        ...supported.output,
        body: [{ ...body, text: `${told} A sequel film was announced.` }],
      })
    )
    await composeStory(7)
    // The first sentence only repeats the headline.
    expect(repo.insertDraft.mock.calls[0][1].body[0]).toEqual({
      type: 'paragraph',
      text: `Keiichiro Saito is the director. ${body.text}`,
    })
    expect(state.decided).toEqual([])
  })

  it('holds a main claim that is not the headline', async () => {
    env.NEWS_AUTO_PUBLISH = 'false'
    const paragraphs = ['Frieren Shows Its Cast', page.paragraphs[1]]
    readSourcePages.mockResolvedValue({ pages: [{ ...page, paragraphs }] })
    await composeStory(7)
    expect(codes()).toContain('unconfirmed')
    expect(reading).not.toHaveBeenCalled()
  })
})
