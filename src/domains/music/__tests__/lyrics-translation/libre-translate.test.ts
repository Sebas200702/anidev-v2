/**
 * Tests for the LibreTranslate-compatible translation provider.
 *
 * @module domains/music/__tests__/lyrics-translation/libre-translate
 */
import { describe, expect, it, vi } from 'vitest'
import { createLibreTranslateProvider } from '@music/services/lyrics-translation/libre-translate'

const ok = (body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status: 200 }))

describe('createLibreTranslateProvider', () => {
  it('posts the lines to {url}/translate and returns the translated array', async () => {
    const fetchMock = vi
      .fn()
      .mockReturnValue(ok({ translatedText: ['a', 'b'] }))
    const provider = createLibreTranslateProvider({
      url: 'http://lt.local:5000/',
      apiKey: 'secret',
      fetch: fetchMock,
    })
    const result = await provider.translate(['x', 'y'], {
      source: 'ja',
      target: 'en',
    })
    expect(result).toEqual(['a', 'b'])
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://lt.local:5000/translate')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({
      q: ['x', 'y'],
      source: 'ja',
      target: 'en',
      format: 'text',
      api_key: 'secret',
    })
  })

  it('omits api_key when none is set and uses auto for an unknown source', async () => {
    const fetchMock = vi.fn().mockReturnValue(ok({ translatedText: ['a'] }))
    const provider = createLibreTranslateProvider({
      url: 'http://lt.local',
      fetch: fetchMock,
    })
    await provider.translate(['x'], { source: 'und', target: 'en' })
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      q: ['x'],
      source: 'auto',
      target: 'en',
      format: 'text',
    })
  })

  it('pivots through English for a non-English source targeting Spanish', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => ok({ translatedText: ['en1', 'en2'] }))
      .mockImplementationOnce(() => ok({ translatedText: ['es1', 'es2'] }))
    const provider = createLibreTranslateProvider({
      url: 'http://lt.local',
      fetch: fetchMock,
    })
    const result = await provider.translate(['a', 'b'], {
      source: 'ja',
      target: 'es',
    })
    expect(result).toEqual(['es1', 'es2'])
    const bodies = fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body))
    expect(bodies[0]).toMatchObject({
      q: ['a', 'b'],
      source: 'ja',
      target: 'en',
    })
    expect(bodies[1]).toMatchObject({
      q: ['en1', 'en2'],
      source: 'en',
      target: 'es',
    })
  })

  it('does not pivot for English targets or an English source', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation(() => ok({ translatedText: ['x'] }))
    const provider = createLibreTranslateProvider({
      url: 'http://lt.local',
      fetch: fetchMock,
    })
    await provider.translate(['a'], { source: 'ja', target: 'en' })
    await provider.translate(['a'], { source: 'en', target: 'es' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('falls back to a newline-joined request when the array answer mismatches', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => ok({ translatedText: ['only'] }))
      .mockImplementationOnce(() => ok({ translatedText: 'one\ntwo' }))
    const provider = createLibreTranslateProvider({
      url: 'http://lt.local',
      fetch: fetchMock,
    })
    const result = await provider.translate(['a', 'b'], {
      source: 'ja',
      target: 'en',
    })
    expect(result).toEqual(['one', 'two'])
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).q).toBe('a\nb')
  })

  it('throws on http errors and when the fallback still mismatches', async () => {
    const failing = createLibreTranslateProvider({
      url: 'http://lt.local',
      fetch: vi.fn().mockResolvedValue(new Response('no', { status: 500 })),
    })
    await expect(
      failing.translate(['x'], { source: 'ja', target: 'en' })
    ).rejects.toThrow()
    const short = createLibreTranslateProvider({
      url: 'http://lt.local',
      fetch: vi.fn().mockImplementation(() => ok({ translatedText: ['only'] })),
    })
    await expect(
      short.translate(['x', 'y'], { source: 'ja', target: 'en' })
    ).rejects.toThrow()
  })
})
