/**
 * Tests for the cached, stanza-aware lyrics translation service.
 *
 * @module domains/music/__tests__/lyrics-translation/translation-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createLyricsTranslationService } from '@music/services/lyrics-translation/service'

const store = new Map<string, (string | null)[]>()
const cache = {
  get: vi.fn(async (key: string) => store.get(key) ?? null),
  set: vi.fn(async (key: string, value: (string | null)[]) => {
    store.set(key, value)
  }),
}
const translate = vi.fn()
const echo = (text: string) => `T:${text}`

beforeEach(() => {
  store.clear()
  vi.clearAllMocks()
  // The provider answers one string per item; stanzas keep their newlines.
  translate.mockImplementation(async (items: string[]) =>
    items.map((item) => item.split('\n').map(echo).join('\n'))
  )
})

const make = () =>
  createLyricsTranslationService({ cache, provider: { translate } })

describe('createLyricsTranslationService', () => {
  it('is disabled without a provider', async () => {
    const service = createLyricsTranslationService({ cache })
    expect(service.isEnabled).toBe(false)
    expect(await service.translate(1, 'es', ['あ'], 'ja')).toBeUndefined()
  })

  it('translates a stanza in one request and serves the cache afterwards', async () => {
    const service = make()
    expect(service.isEnabled).toBe(true)
    const lines = ['あい', 'うえ', 'おか']
    expect(await service.translate(1, 'es', lines, 'ja')).toEqual([
      'T:あい',
      'T:うえ',
      'T:おか',
    ])
    expect(translate).toHaveBeenCalledTimes(1)
    expect(translate).toHaveBeenCalledWith(['あい\nうえ\nおか'], {
      source: 'ja',
      target: 'es',
    })
    await service.translate(1, 'es', lines, 'ja')
    expect(translate).toHaveBeenCalledTimes(1)
  })

  it('chunks long lyrics into stanzas of 8 lines', async () => {
    const lines = Array.from(
      { length: 10 },
      (_, index) => `あ${'い'.repeat(index + 1)}`
    )
    await make().translate(1, 'en', lines, 'ja')
    expect(translate).toHaveBeenCalledTimes(2)
    expect(translate.mock.calls[0][0][0].split('\n')).toHaveLength(8)
  })

  it('falls back to per-line when the split count mismatches', async () => {
    translate.mockResolvedValueOnce(['only one line'])
    const out = await make().translate(1, 'en', ['あい', 'うえ'], 'ja')
    expect(translate).toHaveBeenLastCalledWith(
      ['あい', 'うえ'],
      expect.anything()
    )
    expect(out).toEqual(['T:あい', 'T:うえ'])
  })

  it('never sends latin lines and keeps them; translates only CJK parts', async () => {
    const out = await make().translate(
      1,
      'en',
      ['la la la', 'Anytime yah (どこでも)'],
      'ja'
    )
    expect(out).toEqual(['la la la', 'Anytime yah (T:どこでも)'])
    expect(translate).toHaveBeenCalledWith(['どこでも'], expect.anything())
  })

  it('is unavailable when no line has CJK text', async () => {
    expect(
      await make().translate(1, 'es', ['hello', 'world'], 'und')
    ).toBeUndefined()
    expect(translate).not.toHaveBeenCalled()
  })

  it('retries an unchanged line with its neighbours, then nulls it', async () => {
    translate.mockImplementation(async (items: string[]) =>
      items.map((item) =>
        item
          .split('\n')
          .map((text) => (text === 'うえ' ? text : echo(text)))
          .join('\n')
      )
    )
    const out = await make().translate(1, 'en', ['あい', 'うえ', 'おか'], 'ja')
    expect(out).toEqual(['T:あい', null, 'T:おか'])
    expect(translate).toHaveBeenLastCalledWith(
      ['あい\nうえ\nおか'],
      expect.anything()
    )
    expect(translate).toHaveBeenCalledTimes(2)
  })

  it('keys the cache by version, song, language and text', async () => {
    const service = make()
    await service.translate(1, 'es', ['あ'], 'ja')
    await service.translate(1, 'en', ['あ'], 'ja')
    await service.translate(1, 'es', ['い'], 'ja')
    expect(translate).toHaveBeenCalledTimes(3)
    expect([...store.keys()].every((key) => key.startsWith('v2:'))).toBe(true)
  })

  it('returns undefined when the provider fails and does not cache it', async () => {
    translate.mockRejectedValueOnce(new Error('down'))
    const service = make()
    expect(await service.translate(1, 'es', ['あ'], 'ja')).toBeUndefined()
    expect(store.size).toBe(0)
    expect(await service.translate(1, 'es', ['あ'], 'ja')).toEqual(['T:あ'])
  })
})
