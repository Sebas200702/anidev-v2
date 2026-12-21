/**
 * Generic ISO 639 / BCP-47 fallback of the subtitle language normalizer and
 * parity with the cleanup migration.
 *
 * @module domains/streaming/__tests__/languages/generic-normalize
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { normalizeSubtitleLanguage } from '@streaming/languages'

const code = (raw: string, label?: string) =>
  normalizeSubtitleLanguage(raw, label)?.code ?? null

/** Distinct `episode_subtitle.language` values seen in the local DB. */
const STORED_VALUES = [
  'en',
  'es',
  'pt',
  'zh-Hans',
  'it',
  'ar',
  'fr',
  'de',
  'id',
  'vi',
  'tr',
  'ru',
  'th',
  'ko',
  'fi',
  'ja',
  'nl',
  'no',
  'sw',
  'da',
  'pl',
  'pt-BR',
  'bn',
  'zh-Hant',
  'fa',
  'hun',
  'el',
  'dan',
  'ro',
  'ca',
  'bul',
  'srp',
  'ces',
  'ms',
  'gr',
  'cz',
  'hr',
  'hu',
  'he',
  'mi',
  'su',
  'hi',
  'swe',
  'may',
  'tam',
  'ukr',
  'ta',
  'ba',
  'te',
  'sqi',
  'msa',
  'pi',
  'mal',
  'tel',
  'ti',
  'sin',
  'slv',
  'kat',
  'heb',
  'glg',
]

describe('generic language fallback', () => {
  it.each(STORED_VALUES)('recognises stored value %s', (raw) => {
    expect(code(raw)).not.toBeNull()
  })

  it.each([
    ['hun', 'hu'],
    ['ger', 'de'],
    ['fre', 'fr'],
    ['swe', 'sv'],
    ['heb', 'he'],
    ['dan', 'da'],
    ['bul', 'bg'],
    ['ukr', 'uk'],
    ['fi', 'fi'],
    ['FI', 'fi'],
    ['no', 'no'],
    ['hi', 'hi'],
    ['gr', 'el'],
    ['cz', 'cs'],
    ['ces', 'cs'],
    ['cze', 'cs'],
    ['sqi', 'sq'],
    ['alb', 'sq'],
    ['may', 'ms'],
    ['msa', 'ms'],
    ['kat', 'ka'],
    ['glg', 'gl'],
    ['fil', 'fil'],
    ['iw', 'he'],
    ['sv-SE', 'sv-SE'],
    ['tam', 'ta'],
    ['swa', 'sw'],
    ['ice', 'is'],
    ['wel', 'cy'],
    ['gre', 'el'],
    ['nob', 'nb'],
  ])('canonicalizes %s to %s', (raw, expected) => {
    expect(code(raw)).toBe(expected)
  })

  it('keeps Miruro truncations on their Miruro meaning', () => {
    expect(code('in')).toBe('id')
    expect(code('tu')).toBe('tr')
    expect(code('du')).toBe('nl')
    expect(code('ge')).toBe('de')
    expect(code('ch')).toBe('zh-Hans')
    expect(code('sp')).toBe('es')
    expect(code('po')).toBe('pt')
  })

  it.each(['xx', 'Klingon', '', '  ', 'spl', 'und', 'root', '12'])(
    'returns null for unrecognised %j',
    (raw) => {
      expect(normalizeSubtitleLanguage(raw)).toBeNull()
    }
  )

  // Mirrors tests/canonicalLanguage.test.ts in the scraper (audit labels).
  it.each([
    ['ch', 'Chinese (中文（简体） Netflix)', 'zh-Hans'],
    ['ch', 'Chinese (中文（繁體）| 繁化姬 Netflix)', 'zh-Hant'],
    ['ch', 'Chinese (Traditional)', 'zh-Hant'],
    ['ma', 'Malay (Bahasa Melayu Malay, Netflix)', 'ms'],
    ['ta', 'Tamil', 'ta'],
    ['te', 'Telugu', 'te'],
    ['mi', 'Middle English (English Honorific, MTBB)', 'en'],
    ['pi', 'Pilipino (Filipino) [Netflix', 'fil'],
    ['ar', 'Arabic (العربية Saudi Arabia, Crunchyroll)', 'ar'],
    ['hi', 'Hindi (हिंदी Hindi, Crunchyroll)', 'hi'],
    ['po', 'Polish (Polski Polish Fansub Frixy Subs)', 'pl'],
    ['po', 'Portuguese (Brazil, Crunchyroll)', 'pt-BR'],
    ['po', 'Portuguese (Português Brasil, Crunchyroll)', 'pt-BR'],
    ['sp', 'Spanish (Español Latin America, Crunchyroll)', 'es-419'],
    ['sp', 'Spanish (Español Spanish, Crunchyroll)', 'es'],
    ['sp', 'Spanish (Laos, LA, Crunchyroll)', 'es'],
    ['gr', undefined, 'el'],
    ['cz', undefined, 'cs'],
  ])('resolves %s + %s to %s like the scraper', (raw, label, expected) => {
    expect(code(raw, label)).toBe(expected)
  })

  it('maps a labelless ma to Malay (the only Miruro meaning of ma)', () => {
    expect(code('ma')).toBe('ms')
  })

  it('labels generic codes natively', () => {
    expect(normalizeSubtitleLanguage('hun')?.label).toBe('Magyar')
    expect(normalizeSubtitleLanguage('swe')?.label).toBe('Svenska')
    expect(normalizeSubtitleLanguage('gre')?.label).toBe('Ελληνικά')
    expect(normalizeSubtitleLanguage('fi')?.label).toBe('Suomi')
  })
})

describe('0023 migration parity', () => {
  const sql = readFileSync(
    resolve(
      __dirname,
      '../../../../../drizzle/0023_canonical_subtitle_languages.sql'
    ),
    'utf8'
  )
  const pairs = [...sql.matchAll(/\('([^']+)','([^']+)'\)/g)].map(
    (match) => [match[1], match[2]] as const
  )

  it('lists mapping entries', () => {
    expect(pairs.length).toBeGreaterThan(70)
  })

  it.each(pairs)('SQL %s -> %s matches the TS normalizer', (raw, expected) => {
    expect(code(raw)).toBe(expected)
  })

  it('rewrites every stored non-canonical recognised value', () => {
    const keys = new Set(pairs.map(([raw]) => raw))
    for (const raw of STORED_VALUES) {
      const canonical = code(raw)
      if (canonical && canonical !== raw) expect(keys.has(raw)).toBe(true)
    }
  })
})
