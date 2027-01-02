/** Story 179 with its real page, and a sentence no round settled. */
import './gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { composeStory } from '@news/services/composer'
import { edit, env, reading, repo, reset, state } from './gate-fakes'
import { denying } from './reader-fake'
import {
  ABEMA,
  castStory,
  CRUNCHY,
  episodeStory,
  FILL,
  KAREN,
  NEWS,
  ORPHAN,
  editing,
  TEASER,
  TURNED,
} from './request-stories'

const FIXED = 'Lanterns of Yohira adds Emi Oka and Jiro Abe to its cast'

const stored = () => repo.insertDraft.mock.calls[0]?.[1]
const texts = () =>
  (stored()?.body ?? []).flatMap((block: { type: string; text: string }) =>
    block.type === 'paragraph' ? [block.text] : []
  )

beforeEach(() => {
  reset()
  editing(false)
})

describe('story 179', () => {
  const SUMMARY =
    'A new episode of Monogatari Off & Monster Season, "Yoimonogatari: Mayoi Snail", was announced.'

  const codes = () => state.decided.map(({ code }) => code)
  it('keeps no orphan, no invented summary and no lie unmarked', async () => {
    env.NEWS_AUTO_PUBLISH = 'false'
    episodeStory()
    await composeStory(7)
    expect(stored().standfirst).toBe(SUMMARY)
    expect(texts()).toEqual([
      // What a reader did not find goes, with the sentence leaning on it.
      NEWS,
      KAREN,
      [ABEMA, CRUNCHY].join(' '),
    ])
    expect(JSON.stringify(stored())).not.toContain(ORPHAN)
    expect(state.decided).not.toContainEqual(
      expect.objectContaining({ quote: FILL })
    )
    const cut = state.decided.find(({ code }) => code === 'cut')
    expect(cut).toMatchObject({ detail: expect.stringContaining(FILL) })
    expect(cut).toMatchObject({ detail: expect.stringContaining(TEASER) })
  })

  it('publishes itself only without the invented sentence', async () => {
    env.NEWS_AUTO_PUBLISH = 'true'
    episodeStory()
    editing(true)
    await composeStory(7)
    expect(state.decided).toEqual([])
    expect(stored().standfirst).toBe(SUMMARY)
    expect(texts()).toEqual([
      [TURNED, KAREN].join(' '),
      [ABEMA, CRUNCHY].join(' '),
    ])
  })

  it.each([true, false])('waits while it is there: turned %s', async (can) => {
    env.NEWS_AUTO_PUBLISH = 'true'
    // Of so short a note a third may not go.
    episodeStory(false)
    editing(can)
    await composeStory(7)
    expect(texts().join(' ')).toContain('ongoing storyline')
    expect(codes()).toContain('reading')
  })
})

describe('a sentence one round leaves unclear', () => {
  it('is asked again with what was repaired', async () => {
    env.NEWS_AUTO_PUBLISH = 'false'
    const { headline, body } = castStory()
    const open = body[2].text
    let calls = 0
    reading.mockImplementation(async (input) => {
      calls += 1
      const result = await denying(headline)(input)
      const at = input.sentences.indexOf(open) + 1
      const answers = result.output.answers.map((answer) =>
        calls === 1 && answer.number === at
          ? { ...answer, verdict: 'unclear', places: [] }
          : answer
      )
      return { ...result, output: { answers } }
    })
    edit.mockResolvedValue({
      ok: true,
      model: 'openai/gpt-oss-20b',
      requests: 1,
      usage: {},
      output: { sentences: [FIXED, open] },
    })
    await composeStory(7)
    expect(stored().title).toBe(FIXED)
    expect(reading).toHaveBeenCalledTimes(4)
    expect(state.decided).not.toContainEqual(
      expect.objectContaining({ quote: open })
    )
  })
})
