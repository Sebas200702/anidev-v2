/** What a round spends on a story whose pages cannot be read, or need not. */
import './gate-mocks'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
import {
  env,
  readNewsSources,
  readSourcePages,
  repo,
  reset,
  state,
  write,
} from './gate-fakes'

beforeEach(reset)

describe('the models a round asks', () => {
  it('opens no page and asks nobody while a failed reading waits', async () => {
    readNewsSources.mockResolvedValue(null)
    for (let round = 0; round < 3; round++) {
      expect(await composeStory(7)).toMatchObject({ reason: 'waiting' })
    }
    expect(readSourcePages).toHaveBeenCalledTimes(1)
    expect(readNewsSources).toHaveBeenCalledTimes(1)
    expect(write).not.toHaveBeenCalled()
    expect(repo.insertDraft).not.toHaveBeenCalled()
  })

  it('needs no reader when the facts make an article by hand', async () => {
    env.NEWS_AUTO_PUBLISH = undefined
    expect(await composeStory(7)).toMatchObject({ composedBy: 'model' })
    expect(readSourcePages).not.toHaveBeenCalled()
    expect(readNewsSources).not.toHaveBeenCalled()
  })

  it('still reads the page of a story of one sentence', async () => {
    env.NEWS_AUTO_PUBLISH = undefined
    state.facts = {
      labelled: true,
      events: ['premiere'],
      eventWork: 'Sousou no Frieren',
      dated: ['premiere|2027-01-15|Sousou no Frieren'],
    }
    await composeStory(7)
    expect(readNewsSources).toHaveBeenCalledTimes(1)
  })
})
