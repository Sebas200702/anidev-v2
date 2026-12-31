import { describe, expect, it } from 'vitest'
import { heroTitleSize } from '@anime/components/anime-landing/hero-title'

describe('heroTitleSize', () => {
  it('keeps a short season at the drawn size', () => {
    expect(heroTitleSize('Fall').board).toBe(190)
  })

  it('shrinks a long word so the posters leave it whole', () => {
    expect(heroTitleSize('Primavera').board).toBe(96)
  })

  it('caps two words and counts the year in the phone line', () => {
    expect(heroTitleSize('Musim Semi')).toEqual({ board: 120, line: 15 })
  })
})
