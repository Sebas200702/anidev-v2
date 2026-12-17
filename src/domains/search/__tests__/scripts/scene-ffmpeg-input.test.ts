/**
 * HLS-only ffmpeg input flags: applied to HLS URLs, never to other containers.
 *
 * @module domains/search/__tests__/scripts/scene-ffmpeg-input
 */
import { describe, expect, it } from 'vitest'
import {
  decodeArgs,
  inputFlags,
  stillArgs,
} from '../../../../../scripts/scene-index/ffmpeg'
import { decodeSetup } from '../../../../../scripts/scene-index/throughput-decode'

const URL = 'http://localhost:4321/api/stream/1.animeav1.sub/9/sig'
const PICKY = '-extension_picky'

describe('inputFlags', () => {
  it('returns the HLS demuxer options only for HLS', () => {
    expect(inputFlags(true)).toContain(PICKY)
    expect(inputFlags(false)).toEqual([])
  })
})

describe('ffmpeg input args', () => {
  it('software decode: non-HLS url has no HLS flags, HLS keeps them', () => {
    const seek = { start: 10, len: 60 }
    const plain = decodeArgs(URL, 8, 8, [], '/x', seek)
    expect(plain).not.toContain(PICKY)
    expect(plain.slice(plain.indexOf('-i'), plain.indexOf('-i') + 2)).toEqual([
      '-i',
      URL,
    ])
    expect(decodeArgs(URL, 8, 8, [], '/x', seek, true)).toContain(PICKY)
  })

  it('vaapi decode: non-HLS url keeps vaapi + fps sampling, no HLS flags', () => {
    const { args } = decodeSetup(URL, true, [], '/x', undefined, false)
    expect(args).not.toContain(PICKY)
    expect(args).toContain('vaapi')
    expect(args[args.indexOf('-i') + 1]).toBe(URL)
    expect(args[args.indexOf('-vf') + 1]).toContain('scale_vaapi')
    expect(decodeSetup(URL, true, [], '/x', undefined, true).args).toContain(
      PICKY
    )
  })

  it('stills: non-HLS url has no HLS flags', () => {
    expect(stillArgs(URL, 5, '/o.jpg')).not.toContain(PICKY)
    expect(stillArgs(URL, 5, '/o.jpg', true)).toContain(PICKY)
  })
})
