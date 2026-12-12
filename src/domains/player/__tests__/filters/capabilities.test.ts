import { describe, expect, it } from 'vitest'
import {
  applyRemotePlayback,
  detectCapabilities,
} from '@player/filters/capabilities'

describe('detectCapabilities', () => {
  it('prefers the newer backend when both exist', () => {
    const caps = detectCapabilities({ webgpu: true, webgl2: true })
    expect(caps.backend).toBe('webgpu')
  })

  it('falls back to the older backend', () => {
    expect(detectCapabilities({ webgpu: false, webgl2: true }).backend).toBe(
      'webgl2'
    )
  })

  it('disables everything with a reason when nothing is supported', () => {
    const caps = detectCapabilities({ webgpu: false, webgl2: false })
    expect(caps.backend).toBeNull()
    expect(caps.cleanup).toEqual({
      available: false,
      reason: 'unsupported-device',
    })
    expect(caps.upscalers.cas).toEqual({
      available: false,
      reason: 'unsupported-device',
    })
  })

  it('enables Anime4K and keeps the unfinished upscalers declared', () => {
    const { upscalers } = detectCapabilities({ webgpu: false, webgl2: true })
    expect(upscalers.off.available).toBe(true)
    expect(upscalers.fsr1.available).toBe(true)
    expect(upscalers['anime4k-light']).toEqual({ available: true })
    expect(upscalers['anime4k-quality']).toEqual({ available: true })
    expect(upscalers['real-cugan']).toEqual({
      available: false,
      reason: 'experimental',
    })
  })
})

describe('declared but disabled options', () => {
  it('keeps temporal denoise and Real-CUGAN disabled on a capable device', () => {
    const caps = detectCapabilities({ webgpu: true, webgl2: true })
    expect(caps.temporalDenoise).toEqual({
      available: false,
      reason: 'coming-soon',
    })
    expect(caps.upscalers['real-cugan'].available).toBe(false)
  })

  it('disables Anime4K with a reason without any GPU API', () => {
    const caps = detectCapabilities({ webgpu: false, webgl2: false })
    expect(caps.upscalers['anime4k-quality'].reason).toBe('unsupported-device')
  })
})

describe('applyRemotePlayback', () => {
  it('disables every option while casting', () => {
    const caps = applyRemotePlayback(
      detectCapabilities({ webgpu: true, webgl2: true }),
      true
    )
    expect(caps.cleanup.reason).toBe('remote-playback')
    expect(caps.upscalers.fsr1.reason).toBe('remote-playback')
    expect(caps.upscalers['anime4k-quality'].reason).toBe('remote-playback')
  })

  it('returns the capabilities untouched when not casting', () => {
    const caps = detectCapabilities({ webgpu: true, webgl2: true })
    expect(applyRemotePlayback(caps, false)).toBe(caps)
  })
})
