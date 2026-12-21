/**
 * Empty-input guards of the image-search reducers (SonarCloud S6959).
 *
 * @module domains/search/__tests__/services/image-search-empty-reduce
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

describe('image search reducers on empty input', () => {
  it('llm-step toGroups skips a franchise group without rows', async () => {
    const { toGroups } = await import('@search/services/image-search/llm-step')
    expect(toGroups([[]], [])).toEqual([])
  })

  it('hash-multi topOf returns undefined for an empty group', async () => {
    const { topOf } = await import('@search/services/image-search/hash-multi')
    expect(topOf([])).toBeUndefined()
  })
})
