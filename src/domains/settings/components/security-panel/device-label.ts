/**
 * A session's device name in the page language.
 *
 * @module domains/settings/components/security-panel/device-label
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

/** `describeDevice` writes `Chrome on Windows`; the names stay as they are. */
export const localizeDevice = (
  locale: Locale | undefined,
  name: string
): string => {
  const t = translator(locale)
  const [, browser, system] = /^(.+) on (.+)$/.exec(name) ?? []
  return browser && system
    ? t('{browser} on {system}', { browser, system })
    : t(name)
}
