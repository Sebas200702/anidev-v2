/**
 * @module domains/settings/__tests__/catalog/lists
 */
import { listsPage } from '@settings/catalog/pages/lists'
import { SETTINGS_KEYS } from '@settings/constants'
import { expect, it } from 'vitest'

const settings = listsPage.blocks.flatMap(({ settings }) => settings)

it("needs an account and keeps today's behavior by default", () => {
  expect(listsPage.needsAccount).toBe(true)
  const byPath = Object.fromEntries(settings.map((s) => [s.path, s.fallback]))
  expect(byPath).toEqual({
    'site.lists.defaultStatus': 'plan_to_watch',
    'site.lists.moveAsIWatch': false,
    'site.lists.completionThreshold': 0.9,
  })
})

it('lives in the site group', () => {
  for (const { path } of settings) {
    expect(path.split('.')[0]).toBe('site')
    expect(Object.keys(SETTINGS_KEYS)).toContain('site')
  }
})
