/**
 * Unit tests for the chapter language labels.
 *
 * @module domains/manga/__tests__/utils/language-label
 */
import { describe, expect, it } from 'vitest'
import { languageLabel } from '../../utils/language-label'

describe('languageLabel', () => {
  it('names known codes and their regional variants', () => {
    expect(languageLabel('es')).toBe('Español')
    expect(languageLabel('pt-BR')).toBe('Português (BR)')
    expect(languageLabel('fr-CA')).toBe('Français')
  })

  it('shows unknown codes in capitals', () => {
    expect(languageLabel('xx')).toBe('XX')
  })
})
