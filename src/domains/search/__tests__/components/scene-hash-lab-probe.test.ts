/**
 * Probe gating, upload body and wire schema of the scene-hash lab (S28 T41).
 *
 * @module domains/search/__tests__/components/scene-hash-lab-probe
 */
import { describe, expect, it } from 'vitest'
import {
  probeMetaSchema,
  uaShort,
} from '@search/components/scene-hash-lab/probe-schema'
import {
  buildProbeForm,
  createProbeGate,
} from '@search/components/scene-hash-lab/probe-upload'

describe('createProbeGate', () => {
  it('admits one frame per gap, up to the count, only once armed', () => {
    const gate = createProbeGate(2, 2000)
    expect(gate.take(0)).toBe(false)
    gate.arm()
    expect(gate.take(10_000)).toBe(true)
    expect(gate.take(11_000)).toBe(false)
    expect(gate.take(12_000)).toBe(true)
    expect(gate.take(20_000)).toBe(false)
  })

  it('gives a slot back on refund', () => {
    const gate = createProbeGate(1, 1000)
    gate.arm()
    expect(gate.take(0)).toBe(true)
    gate.refund()
    expect(gate.take(5000)).toBe(true)
  })
})

describe('probe wire format', () => {
  const frame = {
    ptsMs: 1000,
    currentTime: 1.01,
    mediaTime: null,
    phash: '0123456789abcdef',
    dhash: 'fedcba9876543210',
  }
  const meta = {
    sourceId: '168760.sun.sub',
    malId: 38000,
    episode: 5,
    captureMode: 'bitmap-native',
    diagnostics: { userAgent: 'x' },
    frames: [frame],
  }

  it('accepts a valid meta and rejects malformed hashes', () => {
    expect(probeMetaSchema.safeParse(meta).success).toBe(true)
    const bad = { ...meta, frames: [{ ...frame, phash: 'zz' }] }
    expect(probeMetaSchema.safeParse(bad).success).toBe(false)
    expect(probeMetaSchema.safeParse({ ...meta, frames: [] }).success).toBe(
      false
    )
  })

  it('builds meta plus one file per frame', () => {
    const form = buildProbeForm(meta, [new Blob(['a']), new Blob(['b'])])
    expect(JSON.parse(String(form.get('meta'))).malId).toBe(38000)
    expect(form.get('frame0')).toBeInstanceOf(Blob)
    expect(form.get('frame1')).toBeInstanceOf(Blob)
  })
})

describe('uaShort', () => {
  it('labels os, browser and major version', () => {
    expect(
      uaShort(
        'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/137.0.0.0 Mobile Safari/537.36'
      )
    ).toBe('android-chrome137')
    expect(
      uaShort('Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Firefox/130.0')
    ).toBe('linux-firefox130')
    expect(uaShort('')).toBe('unknown-browser')
  })
})
