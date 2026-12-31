/**
 * The words of a catalog row in the page language.
 *
 * @module domains/settings/components/setting-row/localize
 */
import type { SettingControl } from '@settings/catalog'
import { LANGUAGES } from '@settings/utils/languages'
import { localizeValue } from '@shared/i18n/format'
import { LOCALES, type Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { localizeNumber } from '@shared/i18n/format/number'

/** A language is named in itself, so those options stay as written. */
const isAutonym = (path: string, label: string) =>
  (path.includes('.language') || path === 'lyrics.layers') &&
  [...LANGUAGES, ...LOCALES].some((language) => language.label === label)

/**
 * Translates the options of a control; values stay as stored.
 *
 * @param path - Setting the control belongs to
 */
export const localizeControl = (
  control: SettingControl,
  path: string,
  locale: Locale | undefined
): SettingControl => {
  if (!('options' in control)) return control
  const t = translator(locale)
  return {
    ...control,
    options: control.options.map((option) =>
      isAutonym(path, option.label)
        ? option
        : {
            ...option,
            label: localizeNumber(
              locale,
              localizeValue(locale, t(option.label))
            ),
          }
    ),
  }
}
