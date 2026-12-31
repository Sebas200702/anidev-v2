/**
 * The drawn copy of a dossier entry in the page language.
 *
 * @module domains/search/components/home-dossier/localize
 * @remarks
 * Entries keep English labels and catalog values. Only the fields below hold
 * closed values; names and titles are never translated.
 */
import { localizeValue } from '@shared/i18n/format'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { localizeNumber } from '@shared/i18n/format/number'

const CLOSED = new Set(['Type', 'Season', 'Source', 'Status', 'Role', 'Kind'])

export const dossierFact = (
  locale: Locale | undefined,
  { key, value }: { key: string; value: string }
): { label: string; text: string } => {
  const t = translator(locale)
  return {
    // `From` elsewhere means a date; here it is the anime of the song.
    label: t(key === 'From' ? 'Song from' : key),
    text: CLOSED.has(key)
      ? localizeValue(locale, t(value))
      : localizeNumber(locale, value),
  }
}
