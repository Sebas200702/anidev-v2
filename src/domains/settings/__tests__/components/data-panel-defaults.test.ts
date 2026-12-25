/**
 * @module domains/settings/__tests__/components/data-panel-defaults
 */
import { loadPrefs } from '@player/services/manga-session/prefs'
import { defaultsOf } from '@settings/components/data-panel/defaults'
import { SETTINGS_KEYS } from '@settings/constants'
import { expect, it, vi } from 'vitest'

vi.mock('@config/env')

it('matches what the reader stores where nothing was chosen', () => {
  expect(defaultsOf(SETTINGS_KEYS.reader)).toEqual(loadPrefs())
})
