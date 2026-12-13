// @vitest-environment happy-dom
/**
 * Still enhancement browser plumbing: image loading and canvas snapshots.
 *
 * @module domains/player/__tests__/services/enhance-still-io
 */
import {
  FallbackError,
  loadCorsImage,
  snapshotUrl,
} from '@player/services/enhance/still-io'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => vi.unstubAllGlobals())

describe('FallbackError', () => {
  it('carries the reason as message and field', () => {
    const error = new FallbackError('webgl' as never)
    expect(error.reason).toBe('webgl')
    expect(error.message).toBe('webgl')
  })
})

describe('loadCorsImage', () => {
  const stubImage = (fire: 'onload' | 'onerror') => {
    const created: Record<string, unknown>[] = []
    class FakeImage {
      crossOrigin = ''
      onload?: () => void
      onerror?: () => void
      set src(value: string) {
        created.push({ src: value, crossOrigin: this.crossOrigin })
        queueMicrotask(() => this[fire]?.())
      }
    }
    vi.stubGlobal('Image', FakeImage)
    return created
  }

  it('resolves the image requested anonymously', async () => {
    const created = stubImage('onload')
    const image = await loadCorsImage('https://cdn/p.webp')
    expect(image).toBeDefined()
    expect(created).toEqual([
      { src: 'https://cdn/p.webp', crossOrigin: 'anonymous' },
    ])
  })

  it('rejects when the image fails', async () => {
    stubImage('onerror')
    await expect(loadCorsImage('https://cdn/x')).rejects.toThrow(
      'page image failed'
    )
  })
})

describe('snapshotUrl', () => {
  const canvasWith = (blob: Blob | null) =>
    ({
      toBlob: (cb: (b: Blob | null) => void, type: string, quality: number) => {
        expect([type, quality]).toEqual(['image/webp', 0.95])
        cb(blob)
      },
    }) as unknown as HTMLCanvasElement

  it('resolves an object URL of the encoded canvas', async () => {
    const create = vi.fn().mockReturnValue('blob:snap')
    vi.stubGlobal('URL', { createObjectURL: create })
    const blob = new Blob(['x'])
    await expect(snapshotUrl(canvasWith(blob))).resolves.toBe('blob:snap')
    expect(create).toHaveBeenCalledWith(blob)
  })

  it('rejects when the canvas cannot be encoded', async () => {
    await expect(snapshotUrl(canvasWith(null))).rejects.toThrow('empty')
  })
})
