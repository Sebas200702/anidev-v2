/**
 * @module domains/search/__tests__/components/quick-search/quick-search-search-key
 */
import { getSearchKey } from '@search/components/quick-search/search-key'
import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ readPrefs: vi.fn() }))
vi.mock('@player/services/persistence', () => ({
  readPrefs: mocks.readPrefs,
}))

beforeEach(() => mocks.readPrefs.mockReset())

it('is "/" until the viewer chooses another key', () => {
  mocks.readPrefs.mockReturnValue({ controls: { keys: {} } })
  expect(getSearchKey()).toBe('/')
})

it('is the key the viewer chose in the shortcuts', () => {
  mocks.readPrefs.mockReturnValue({ controls: { keys: { search: 'q' } } })
  expect(getSearchKey()).toBe('q')
})

it('falls back to "/" when the preferences cannot be read', () => {
  mocks.readPrefs.mockReturnValue(undefined)
  expect(getSearchKey()).toBe('/')
})
