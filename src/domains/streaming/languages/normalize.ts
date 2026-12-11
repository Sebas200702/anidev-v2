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
import type { NormalizedSubtitleLanguage } from './types'

const capitalize = (value: string): string =>
  value.charAt(0).toLocaleUpperCase(value) + value.slice(1)

/** Native label for a canonical code: `Intl.DisplayNames`, then fixed map. */
export const getLanguageLabel = (code: string): string => {
  try {
    const native = new Intl.DisplayNames([code], { type: 'language' }).of(code)
    if (native && native !== code) return capitalize(native)
  } catch {
    // Invalid tag or missing ICU data: use the fixed table.
  }
  return FALLBACK_LABELS[code] ?? code
}

/**
 * Normalizes a raw provider language string into a canonical BCP-47 code and
 * native label.
 *
 * @param raw - Raw language string (ISO 639-1/2, BCP-47, English name, or a
 * Miruro truncation)
 * @param label - Optional provider label that disambiguates truncations
 * (`po` + `POL` → `pl`, `sp` + `Latino` → `es-419`)
 * @returns Canonical `{ code, label }`, or `null` for unknown values: the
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
  const code = override?.code ?? LANGUAGE_CODE_MAP[key]
  if (!code) return null
  return { code, label: getLanguageLabel(code) }
}
