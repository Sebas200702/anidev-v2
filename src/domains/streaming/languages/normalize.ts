/**
 * Raw language string → canonical `{ code, label }`.
 *
 * @module domains/streaming/languages/normalize
 */
import {
  FALLBACK_LABELS,
  LABEL_OVERRIDES,
  LANGUAGE_CODE_MAP,
} from './constants'
import { ISO639_2_TO_1 } from './iso639'
import type { NormalizedSubtitleLanguage } from './types'

const capitalize = (value: string, locale: string): string =>
  value.charAt(0).toLocaleUpperCase(locale) + value.slice(1)

/** Native label for a canonical code: `Intl.DisplayNames`, then fixed map. */
export const getLanguageLabel = (code: string): string => {
  try {
    const native = new Intl.DisplayNames([code], { type: 'language' }).of(code)
    if (native && native !== code) return capitalize(native, code)
  } catch {
    // Invalid tag or missing ICU data: use the fixed table.
  }
  return FALLBACK_LABELS[code] ?? code
}

const DISPLAY_NAMES = new Intl.DisplayNames(['en'], {
  type: 'language',
  fallback: 'none',
})

/** CLDR 2-letter alias of a 3-letter code (`hun` → `hu`), if any. */
const cldrAlias = (language: string): string | undefined => {
  try {
    const [base] = Intl.getCanonicalLocales(language)
    return base && base.length === 2 ? base : undefined
  } catch {
    return undefined
  }
}

/**
 * Canonicalizes a real ISO 639-1/2 or BCP-47 tag; `null` when the value is
 * not a recognised language (so `xx` and `Klingon` are dropped).
 */
const canonicalizeGenericTag = (key: string): string | null => {
  const [language, ...rest] = key.split(/[-_]/)
  if (!/^[a-z]{2,3}$/.test(language ?? '')) return null
  const alias =
    ISO639_2_TO_1[language as string] ?? cldrAlias(language as string)
  const tag = [alias ?? language, ...rest].join('-')
  try {
    const [canonical] = Intl.getCanonicalLocales(tag)
    if (!canonical || !DISPLAY_NAMES.of(canonical)) return null
    return canonical
  } catch {
    return null
  }
}

/**
 * Normalizes a raw provider language string into a canonical BCP-47 code and
 * native label.
 *
 * @param raw - Raw language string (ISO 639-1/2, BCP-47, English name, or a
 * Miruro truncation)
 * @param label - Optional provider label that disambiguates truncations
 * (`po` + `POL` → `pl`, `sp` + `Latino` → `es-419`)
 * @returns Canonical `{ code, label }`, or `null` for strings that are not a
 * recognised language: the
 * server never emits a raw unknown code as a label, callers drop the entry
 */
export const normalizeSubtitleLanguage = (
  raw: string,
  label?: string | null
): NormalizedSubtitleLanguage | null => {
  const key = raw.trim().toLowerCase()
  const hint = label?.trim()
  const override = hint
    ? LABEL_OVERRIDES.find(
        (entry) => entry.raw === key && entry.hint.test(hint)
      )
    : undefined
  const code =
    override?.code ?? LANGUAGE_CODE_MAP[key] ?? canonicalizeGenericTag(key)
  if (!code) return null
  return { code, label: getLanguageLabel(code) }
}
