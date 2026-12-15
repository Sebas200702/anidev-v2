/**
 * Tests for {@link sniffImageMime}.
 */
import { describe, expect, it } from 'vitest'
import { sniffImageMime } from '@media/utils/image/sniff-mime'

const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0))

describe('sniffImageMime', () => {
  it.each([
    ['image/jpeg', [0xff, 0xd8, 0xff, 0xe0, 0]],
    ['image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
    ['image/gif', ascii('GIF89a')],
    ['image/webp', [...ascii('RIFF'), 1, 2, 3, 4, ...ascii('WEBPVP8 ')]],
    ['image/avif', [0, 0, 0, 0x1c, ...ascii('ftypavif'), 0, 0, 0, 0]],
  ])('detects %s', (mime, bytes) => {
    expect(sniffImageMime(Buffer.from(bytes))).toBe(mime)
  })

  it('returns undefined for unknown or short input', () => {
    expect(sniffImageMime(Buffer.from('hello world!'))).toBeUndefined()
    expect(sniffImageMime(Buffer.from([0xff]))).toBeUndefined()
  })
})
