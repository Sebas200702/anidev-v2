// @vitest-environment happy-dom
/**
 * A view chosen on any list is stored under the key of "Show lists as".
 *
 * @module domains/settings/__tests__/components/save-view
 */
import { VIEW_CHOSEN_EVENT } from '@components/view-switch/client'
import { SETTINGS_KEYS } from '@settings/constants'
import { initViewPreference } from '@settings/components/settings-boot/save-view'
import { beforeEach, expect, it, vi } from 'vitest'

const stored = () =>
  JSON.parse(localStorage.getItem(SETTINGS_KEYS.site) ?? '{}')

beforeEach(() => localStorage.clear())

it('saves the choice beside the other settings and announces the change', () => {
  localStorage.setItem(
    SETTINGS_KEYS.site,
    JSON.stringify({ search: { view: 'grid', sort: 'score' } })
  )
  const announced = vi.fn()
  window.addEventListener('storage', announced)
  initViewPreference()
  initViewPreference()
  document.dispatchEvent(new CustomEvent(VIEW_CHOSEN_EVENT, { detail: 'list' }))
  expect(stored()).toEqual({ search: { view: 'list', sort: 'score' } })
  expect(announced).toHaveBeenCalledTimes(1)
})
