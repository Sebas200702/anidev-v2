/**
 * Unit tests for segment container sniffing.
 *
 * @module domains/streaming/__tests__/services/segment-type
 */
import { describe, expect, it } from 'vitest'
import {
  peekSegmentType,
  sniffSegmentType,
} from '@streaming/services/streaming/segment-type'

const tsBytes = (length = 376): Uint8Array<ArrayBuffer> => {
  const bytes = new Uint8Array(length)
  bytes[0] = 0x47
  if (length > 188) bytes[188] = 0x47
  return bytes
}

const boxBytes = (name: string): Uint8Array<ArrayBuffer> => {
  const bytes = new Uint8Array(16)
  bytes.set(new TextEncoder().encode(name), 4)
  return bytes
}

describe('sniffSegmentType', () => {
  it('detects MPEG-TS by the sync byte at 0 and 188', () => {
    expect(sniffSegmentType(tsBytes())).toBe('video/mp2t')
  })

  it('accepts exactly one whole TS packet', () => {
    expect(sniffSegmentType(tsBytes(188))).toBe('video/mp2t')
  })

  it('rejects a body shorter than a TS packet (a 0x47 AES key)', () => {
    expect(sniffSegmentType(tsBytes(16))).toBeUndefined()
  })

  it('rejects a TS chunk whose second sync byte is missing', () => {
    const bytes = tsBytes()
    bytes[188] = 0x00
    expect(sniffSegmentType(bytes)).toBeUndefined()
  })

  it.each(['ftyp', 'styp', 'moof', 'sidx', 'moov'])(
    'detects ISO-BMFF by the %s box',
    (name) => {
      expect(sniffSegmentType(boxBytes(name))).toBe('video/mp4')
    }
  )

  it('detects ADTS AAC', () => {
    expect(sniffSegmentType(new Uint8Array([0xff, 0xf1, 0x50, 0x80]))).toBe(
      'audio/aac'
    )
  })

  it('returns undefined for unknown bytes', () => {
    expect(sniffSegmentType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      undefined
    )
  })

  it('returns undefined for too-short input', () => {
    expect(sniffSegmentType(new Uint8Array([]))).toBeUndefined()
    expect(sniffSegmentType(new Uint8Array([0xff]))).toBeUndefined()
  })
})

describe('peekSegmentType', () => {
  it('re-emits the peeked bytes first and streams the rest unchanged', async () => {
    const source = tsBytes(400)
    const stream = new Response(source).body as ReadableStream<Uint8Array>
    const { mimeType, body } = await peekSegmentType(stream, 'image/jpeg')
    expect(mimeType).toBe('video/mp2t')
    expect(new Uint8Array(await new Response(body).arrayBuffer())).toEqual(
      source
    )
  })

  it('keeps a media upstream type without reading the body', async () => {
    const stream = new Response('x').body as ReadableStream<Uint8Array>
    const { mimeType, body } = await peekSegmentType(stream, 'video/mp4')
    expect(mimeType).toBe('video/mp4')
    expect(body).toBe(stream)
  })

  it('does not sniff a 206 that starts mid-segment', async () => {
    const stream = new Response(tsBytes(400)).body as ReadableStream<Uint8Array>
    const { mimeType, body } = await peekSegmentType(stream, 'image/jpeg', {
      status: 206,
      contentRange: 'bytes 1000-1999/5000',
    })
    expect(mimeType).toBe('image/jpeg')
    expect(body).toBe(stream)
  })

  it('sniffs a 206 that starts at byte 0', async () => {
    const stream = new Response(tsBytes(400)).body as ReadableStream<Uint8Array>
    const { mimeType } = await peekSegmentType(stream, 'image/jpeg', {
      status: 206,
      contentRange: 'bytes 0-399/5000',
    })
    expect(mimeType).toBe('video/mp2t')
  })

  it('releases the reader lock when the peek read rejects', async () => {
    const stream = new ReadableStream<Uint8Array>({
      pull: () => Promise.reject(new Error('boom')),
    })
    await expect(peekSegmentType(stream, 'image/jpeg')).rejects.toThrow('boom')
    expect(stream.locked).toBe(false)
  })

  it('passes a null body through', async () => {
    const { mimeType, body } = await peekSegmentType(null, 'image/jpeg')
    expect(mimeType).toBe('image/jpeg')
    expect(body).toBeNull()
  })
})
