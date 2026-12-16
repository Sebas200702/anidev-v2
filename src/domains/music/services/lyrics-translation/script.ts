/**
 * Script and language detection of lyric text.
 *
 * @module domains/music/services/lyrics-translation/script
 * @remarks Heuristic by Unicode block: Latin text cannot be told apart by
 * script, so its language stays `und` (undetermined) rather than guessed.
 */

/** Writing system found in a text. */
export type LyricScript = 'kana' | 'han' | 'hangul' | 'latin' | 'other'

const KANA = /[぀-ヿㇰ-ㇿｦ-ﾟ]/
const HAN = /[㐀-䶿一-鿿]/
const HANGUL = /[가-힯ᄀ-ᇿ]/
const LATIN = /[A-Za-zÀ-ɏ]/

const LABELS: Record<string, string> = {
  ja: 'Japanese',
  zh: 'Chinese',
  ko: 'Korean',
  es: 'Spanish',
  en: 'English',
  pt: 'Portuguese',
  fr: 'French',
}

/** Whether `text` holds Han characters (kanji) */
export const hasHan = (text: string): boolean => HAN.test(text)

/** Whether `text` holds kana. */
export const hasKana = (text: string): boolean => KANA.test(text)

/** Dominant script of `text`; kana wins since it only exists in Japanese. */
export const detectScript = (text: string): LyricScript => {
  if (KANA.test(text)) return 'kana'
  if (HANGUL.test(text)) return 'hangul'
  if (HAN.test(text)) return 'han'
  return LATIN.test(text) ? 'latin' : 'other'
}

/** ISO 639-1 code implied by the script, `und` when it cannot be told. */
export const detectLanguage = (text: string): string => {
  const script = detectScript(text)
  if (script === 'kana') return 'ja'
  if (script === 'han') return 'zh'
  if (script === 'hangul') return 'ko'
  return 'und'
}

/** Human label of a language code; `Translation` when unknown. */
export const getLanguageLabel = (code: string): string =>
  LABELS[code] ?? 'Translation'
