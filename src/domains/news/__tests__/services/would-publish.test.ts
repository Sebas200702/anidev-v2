/** The dry decision is the gate's own, with the switch taken as on. */
import '@news/__tests__/services/gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { env, evidence, repo, reset } from '@news/__tests__/services/gate-fakes'
import type { Decide, GateOptions } from '@news/repositories/news-draft'
import { composeStory } from '@news/services/composer'

const stored = async () => {
  await composeStory(1)
  const [, , decide, options] = repo.insertDraft.mock.calls[0]

  return {
    doubts: (decide as Decide)(evidence),
    options: options as GateOptions,
  }
}

beforeEach(reset)

describe('would_publish', () => {
  it('is true with the switch off for what only the switch holds', async () => {
    env.NEWS_AUTO_PUBLISH = undefined
    const { doubts, options } = await stored()
    expect(doubts.map(({ code }) => code)).toContain('auto-off')
    expect(options.dry?.(evidence)).toEqual([])
    expect(options.canPublish).toBe(false)
  })

  it('is false for what the gate holds', async () => {
    env.NEWS_AUTO_PUBLISH = undefined
    const { options } = await stored()
    const adult = options.dry?.({ ...evidence, isAdult: true })
    expect(adult).toContainEqual({ code: 'adult' })
  })

  it('ignores the daily limit', async () => {
    const { options } = await stored()
    expect(options.dry?.({ ...evidence, publishedToday: 99 })).toEqual([])
  })
})
