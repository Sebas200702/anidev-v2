/**
 * Fixed native labels for the languages the manga scraper emits.
 *
 * @module domains/streaming/__tests__/languages/fallback-labels
 */
import { describe, expect, it } from 'vitest'
import { FALLBACK_LABELS } from '@streaming/languages/constants'
import { getLanguageLabel } from '@streaming/languages'

const EXPECTED: Record<string, string> = {
  uk: 'Українська',
  ro: 'Română',
  hu: 'Magyar',
  bg: 'Български',
  el: 'Ελληνικά',
  hi: 'हिन्दी',
  fa: 'فارسی',
  ca: 'Català',
  he: 'עברית',
  cs: 'Čeština',
  ms: 'Bahasa Melayu',
  fil: 'Filipino',
}

describe('FALLBACK_LABELS', () => {
  it.each(Object.entries(EXPECTED))('labels %s as %s', (code, label) => {
    expect(FALLBACK_LABELS[code]).toBe(label)
  })

  it('still resolves a label for an unknown code through the fallback chain', () => {
    expect(getLanguageLabel('uk').length).toBeGreaterThan(0)
    expect(getLanguageLabel('zz-unknown')).toBeTruthy()
  })
})
