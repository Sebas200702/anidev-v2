import { describe, expect, it } from 'vitest'
import { getSectionEmblem } from '@components/section-heading/util'

describe('getSectionEmblem', () => {
  it('picks the emblem of the Japanese word', () => {
    expect(getSectionEmblem('話題')).toBe('bars')
    expect(getSectionEmblem('視聴順')).toBe('route')
  })

  it('falls back for an unknown or missing word', () => {
    expect(getSectionEmblem('constructor')).toBe('bookmark')
    expect(getSectionEmblem()).toBe('bookmark')
  })
})
