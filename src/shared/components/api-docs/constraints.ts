/**
 * The schema bounds of a parameter (`1 to 100`, `max 100 chars`) in the
 * reader's language.
 *
 * @module shared/components/api-docs/constraints
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

export const localizeConstraints = (
  locale: Locale | undefined,
  text: string
): string => {
  const t = translator(locale)
  const range = /^(-?\d+) to (-?\d+)( chars)?$/.exec(text)
  if (range) {
    const values = { min: range[1], max: range[2] }
    return range[3]
      ? t('{min} to {max} chars', values)
      : t('{min} to {max}', values)
  }
  const bound = /^(min|max) (-?\d+)( chars)?$/.exec(text)
  if (!bound) return text
  const values = { value: bound[2] }
  if (bound[1] === 'min')
    return bound[3] ? t('min {value} chars', values) : t('min {value}', values)
  return bound[3] ? t('max {value} chars', values) : t('max {value}', values)
}
