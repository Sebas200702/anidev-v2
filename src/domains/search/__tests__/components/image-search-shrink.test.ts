/**
 * Oversized uploads of the image search are shrunk before the request.
 *
 * @module domains/search/__tests__/components/image-search-shrink
 */
import { submitImageSearch } from '@search/components/search-bar/image-search/submit-image-search'
import { MAX_IMAGE_BYTES } from '@search/utils/image-request/constants'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const TOO_LARGE = 'This image is too large. Use one under 5 MB.'
const large = new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], 'shot.png', {
  type: 'image/png',
})
const fetchMock = vi.fn()
const close = vi.fn()
const drawImage = vi.fn()
const toBlob = vi.fn()
const canvas = {
  width: 0,
  height: 0,
  getContext: () => ({ drawImage }),
  toBlob,
}

/** Makes the canvas encode to a blob of `bytes` bytes. */
const encodes = (bytes: number) =>
  toBlob.mockImplementation((done: (blob: Blob) => void) =>
    done(new Blob([new Uint8Array(bytes)], { type: 'image/jpeg' }))
  )
const decodes = (width: number, height: number) =>
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn().mockResolvedValue({ width, height, close })
  )
const sentFile = () => fetchMock.mock.calls[0][1].body.get('image') as File
const submit = (file: File) => submitImageSearch({ file, url: '' })

beforeEach(() => {
  vi.clearAllMocks()
  fetchMock.mockResolvedValue(Response.json({ data: {} }))
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('document', { createElement: () => canvas })
  encodes(10)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('image search upload size', () => {
  it('sends a file within the cap untouched', async () => {
    const small = new File([new Uint8Array(MAX_IMAGE_BYTES)], 'a.png', {
      type: 'image/png',
    })
    const decode = vi.fn()
    vi.stubGlobal('createImageBitmap', decode)
    await submit(small)
    expect(decode).not.toHaveBeenCalled()
    expect(sentFile().size).toBe(MAX_IMAGE_BYTES)
    expect(sentFile().name).toBe('a.png')
    expect(sentFile().type).toBe('image/png')
  })

  it.each([
    [3840, 2160, 1920, 1080],
    [2000, 4000, 960, 1920],
    [800, 600, 800, 600],
  ])('shrinks %ix%i to a %ix%i JPEG', async (w, h, outW, outH) => {
    decodes(w, h)
    await submit(large)
    expect([canvas.width, canvas.height]).toEqual([outW, outH])
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, outW, outH)
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.9)
    expect(sentFile().type).toBe('image/jpeg')
    expect(sentFile().name).toBe('shot.jpg')
    expect(close).toHaveBeenCalled()
  })

  it('reports an undecodable image without a request', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error()))
    expect(await submit(large)).toEqual({ error: TOO_LARGE })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('reports a still too large result without a request', async () => {
    decodes(4000, 3000)
    encodes(MAX_IMAGE_BYTES + 1)
    expect(await submit(large)).toEqual({ error: TOO_LARGE })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(close).toHaveBeenCalled()
  })

  it.each([
    Response.json(
      { data: null, error: 'Request too large', code: 'REQUEST_TOO_LARGE' },
      { status: 413 }
    ),
    new Response('<html></html>', { status: 413 }),
  ])('shows the same message for a 413 response', async (response) => {
    fetchMock.mockResolvedValue(response)
    expect(
      await submitImageSearch({ file: null, url: 'https://a/b.png' })
    ).toEqual({ error: TOO_LARGE })
  })
})
