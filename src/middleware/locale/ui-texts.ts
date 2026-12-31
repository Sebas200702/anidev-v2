/**
 * Gives islands rendered on the server the dictionary of their request.
 *
 * @module middleware/locale/ui-texts
 */
import { AsyncLocalStorage } from 'node:async_hooks'
import type { Locale } from '@shared/i18n/locales'
import { clientDictionary } from '@shared/i18n/translate'

const store = new AsyncLocalStorage<Record<string, string>>()
globalThis.anidevServerTexts = () => store.getStore()

export const runWithUiTexts = <T>(locale: Locale, work: () => T): T =>
  store.run(clientDictionary(locale), work)
