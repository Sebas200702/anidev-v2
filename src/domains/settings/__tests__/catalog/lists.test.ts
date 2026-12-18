/**
 * @module domains/settings/__tests__/catalog/lists
 */
import { listsPage } from '@settings/catalog/pages/lists'
import { SETTINGS_KEYS } from '@settings/constants'
import { expect, it } from 'vitest'

const settings = listsPage.blocks.flatMap(({ settings }) => settings)

it('keeps the paths and moves titles by default', () => {
  const byPath = Object.fromEntries(settings.map((s) => [s.path, s.fallback]))
  expect(byPath).toEqual({
    'site.lists.defaultStatus': 'plan_to_watch',
    'site.lists.moveAsIWatch': true,
    'site.lists.completionThreshold': 0.9,
    'site.lists.playlistVisibility': 'private',
  })
})

it('lives in the site group', () => {
  for (const { path } of settings) {
    expect(path.split('.')[0]).toBe('site')
    expect(Object.keys(SETTINGS_KEYS)).toContain('site')
  }
})
