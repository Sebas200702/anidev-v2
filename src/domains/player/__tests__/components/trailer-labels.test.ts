import {
  getCaptionsLabel,
  getQualityLabel,
  getSpeedLabel,
} from '@player/components/TrailerDockBar'
import { describe, expect, it } from 'vitest'

describe('trailer bar labels', () => {
  it('writes speeds as multiples', () => {
    expect(getSpeedLabel(1)).toBe('1×')
    expect(getSpeedLabel(1.5)).toBe('1.5×')
  })

  it('names the subtitle state', () => {
    expect(getCaptionsLabel(undefined)).toBe('Subs · n/d')
    expect(getCaptionsLabel({ tracks: [] })).toBe('Subs · n/d')
    const tracks = [{ languageCode: 'es', label: 'Español', isAuto: false }]
    expect(getCaptionsLabel({ tracks })).toBe('Subs · off')
    expect(getCaptionsLabel({ tracks, active: 'es' })).toBe('Subs · ES')
  })

  it('shows the quality YouTube picked, informational only', () => {
    expect(getQualityLabel(undefined)).toBe('YouTube · —')
    expect(getQualityLabel(720)).toBe('YouTube · 720p')
    expect(getQualityLabel(1080)).toBe('YouTube · 1080p HD')
  })
})
