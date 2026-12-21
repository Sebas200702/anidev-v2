/**
 * Unit tests for the manga language helpers.
 *
 * @module domains/player/__tests__/utils/manga-language
 */
import { sameBaseLanguage } from '@player/utils/manga-language'
import { describe, expect, it } from 'vitest'

describe('sameBaseLanguage', () => {
  it.each([
    ['es-419', 'es'],
    ['es', 'es-419'],
    ['pt-BR', 'PT'],
    ['en', 'en'],
  ])('treats %s and %s as the same language', (a, b) => {
    expect(sameBaseLanguage(a, b)).toBe(true)
  })

  it.each([
    ['es-419', 'en'],
    ['pt', 'es'],
  ])('treats %s and %s as different languages', (a, b) => {
    expect(sameBaseLanguage(a, b)).toBe(false)
  })
})
