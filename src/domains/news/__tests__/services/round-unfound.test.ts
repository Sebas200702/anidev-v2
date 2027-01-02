/** What a reader did not find, in the drafts of the first production round. */
import './gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { AiError } from '@lib/ai/errors'
import { campDraft } from '@news/__tests__/fixtures/round-drafts'
import type { GateOptions } from '@news/repositories/news-draft'
import { composeStory } from '@news/services/composer'
import { edit, env, evidence, reading, repo, reset, state } from './gate-fakes'
import { denying } from './reader-fake'
import { campStory, courStory, stored } from './round-stories'

const noteOfCuts = () =>
  state.decided.find(({ code }) => code === 'cut')?.detail ?? ''
const quotes = () => state.decided.map(({ quote }) => quote)

beforeEach(() => {
  edit.mockReset()
  reset()
  env.NEWS_AUTO_PUBLISH = 'false'
})

describe('a sentence a reader did not find', () => {
  it.each([
    ['199', courStory, /visual novel|release pattern|North-American/],
    ['203', campStory, /all streamed by Crunchyroll with English dubs/],
  ])('goes from story %s, and is told', async (_, tell, gone) => {
    tell()
    await composeStory(7)
    expect(stored().text).not.toMatch(gone)
    expect(noteOfCuts()).toMatch(gone)
    expect(quotes().join(' ')).not.toMatch(gone)
  })

  it('stays when the other check found it, or it tells the news', async () => {
    campStory()
    const news = campDraft.body[0].split(' The premiere')[0]
    reading.mockImplementation(denying(news))
    await composeStory(7)
    expect(stored().text).toContain('replacing Hisanori Hashimoto')
    expect(stored().text).toContain(news)
    expect(quotes()).toContain(news)
  })

  it('still holds the draft for the system', async () => {
    courStory(false)
    await composeStory(7)
    const options: GateOptions = repo.insertDraft.mock.calls[0][3]
    expect(options.dry?.(evidence)).toContainEqual(
      expect.objectContaining({ code: 'reading' })
    )
  })

  it.each([courStory, campStory])(
    'never publishes itself: %#',
    async (tell) => {
      env.NEWS_AUTO_PUBLISH = 'true'
      tell()
      const result = await composeStory(7)
      expect(result).not.toMatchObject({ isPublished: true })
    }
  )

  it('stays when nobody could read the draft', async () => {
    campStory()
    reading.mockResolvedValue({ ok: false, error: new AiError('no-quota') })
    await composeStory(7)
    expect(stored().text).toContain(campDraft.streamed)
  })
})
