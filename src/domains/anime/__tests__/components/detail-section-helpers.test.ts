import { describe, expect, it } from 'vitest'
import { getDetailSectionJapanese } from '@anime/components/detail-section/helpers'

describe('getDetailSectionJapanese', () => {
  it('returns the japanese name of each tab section', () => {
    expect(getDetailSectionJapanese('overview')).toBe('あらすじ')
    expect(getDetailSectionJapanese('characters')).toBe('キャラクター')
    expect(getDetailSectionJapanese('staff')).toBe('スタッフ')
    expect(getDetailSectionJapanese('music')).toBe('音楽')
    expect(getDetailSectionJapanese('media')).toBe('メディア')
    expect(getDetailSectionJapanese('related')).toBe('関連作品')
    expect(getDetailSectionJapanese('timeline')).toBe('視聴順')
    expect(getDetailSectionJapanese('trailer')).toBe('予告編')
  })

  it('returns undefined for an unknown section id', () => {
    expect(getDetailSectionJapanese('unknown')).toBeUndefined()
  })
})
