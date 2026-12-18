/**
 * "Move them as I watch" and "An episode counts from", as the player reads them.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = vi.hoisted(() => ({ values: {} as Record<string, unknown> }))
vi.mock('@settings/utils/settings-store', () => ({
  readSetting: (path: string) => store.values[path],
}))

import { readStoredProgressSettings } from '@player/engines/episode/progress/stored-settings'

describe('readStoredProgressSettings', () => {
  beforeEach(() => {
    store.values = {}
  })

  it('moves titles by default, as the mockup shows', () => {
    expect(readStoredProgressSettings()).toEqual({ moveInList: true })
  })

  it('keeps an explicit off', () => {
    store.values['site.lists.moveAsIWatch'] = false
    expect(readStoredProgressSettings().moveInList).toBe(false)
  })

  it('sends the share from 70 to 100 and drops the rest', () => {
    store.values['site.lists.completionThreshold'] = 0.7
    expect(readStoredProgressSettings().completionThreshold).toBe(0.7)
    store.values['site.lists.completionThreshold'] = 0.6
    expect(readStoredProgressSettings()).not.toHaveProperty(
      'completionThreshold'
    )
  })
})
