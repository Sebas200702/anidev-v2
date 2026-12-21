/**
 * Scene step cap: fits inside the shared search budget and is not below the
 * measured worst case of a cold hash + banded lookup.
 *
 * @module domains/search/__tests__/services/image-search-scene-timeout
 */
import { IMAGE_SEARCH_BUDGET_MS } from '@search/services/image-search/deadline'
import { SCENE_STEP_TIMEOUT_MS } from '@search/services/image-search/scene-config'
import { describe, expect, it } from 'vitest'

describe('SCENE_STEP_TIMEOUT_MS', () => {
  it('is 5 s and never exceeds the shared search budget', () => {
    expect(SCENE_STEP_TIMEOUT_MS).toBe(5_000)
    expect(SCENE_STEP_TIMEOUT_MS).toBeLessThanOrEqual(IMAGE_SEARCH_BUDGET_MS)
  })
})
