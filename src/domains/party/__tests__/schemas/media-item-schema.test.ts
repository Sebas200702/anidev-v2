import { describe, expect, it } from 'vitest'
import { partyMediaItemSchema } from '@party/schemas'

const item = {
  uid: 'u-1',
  kind: 'episode',
  resourceId: 'episode:5114-3',
  title: 'Fullmetal Alchemist · Ep 3',
  payload: { malId: 5114, episodeId: 3 },
}
const parse = (value: unknown) => partyMediaItemSchema.safeParse(value)

describe('partyMediaItemSchema', () => {
  it('accepts a minimal item and a fully described one', () => {
    expect(parse(item).success).toBe(true)
    expect(
      parse({
        ...item,
        subtitle: 'Anime',
        artworkUrl: '/media/anime/5114/poster',
        durationSeconds: 1440,
        transition: { crossfadeSeconds: 2, autoAdvance: true },
        context: { kind: 'anime', id: '5114' },
      }).success
    ).toBe(true)
  })

  it('works for every media kind', () => {
    for (const kind of ['episode', 'music', 'trailer', 'manga']) {
      expect(parse({ ...item, kind, resourceId: `${kind}:1` }).success).toBe(
        true
      )
    }
    expect(parse({ ...item, kind: 'podcast' }).success).toBe(false)
  })

  it('requires resourceId to be prefixed by the item kind', () => {
    expect(parse({ ...item, resourceId: 'music:1' }).success).toBe(false)
  })

  it('rejects empty or oversized fields and unknown keys', () => {
    expect(parse({ ...item, uid: '' }).success).toBe(false)
    expect(parse({ ...item, title: 'x'.repeat(201) }).success).toBe(false)
    expect(parse({ ...item, durationSeconds: -1 }).success).toBe(false)
    expect(parse({ ...item, src: 'x' }).success).toBe(false)
  })

  it('never carries a signed URL: not in the payload, not in the artwork', () => {
    expect(
      parse({ ...item, payload: { src: 'https://cdn.example/x?sig=1' } })
        .success
    ).toBe(false)
    expect(
      parse({ ...item, artworkUrl: 'https://cdn.example/a.jpg?sig=abc' })
        .success
    ).toBe(false)
    expect(
      parse({ ...item, artworkUrl: 'http://cdn.example/a.jpg' }).success
    ).toBe(false)
    expect(
      parse({ ...item, artworkUrl: 'https://cdn.example/a.jpg' }).success
    ).toBe(true)
  })

  it('caps the payload size', () => {
    expect(
      parse({ ...item, payload: { blob: 'x'.repeat(2100) } }).success
    ).toBe(false)
  })
})

describe('partyMediaItemSchema stored artwork', () => {
  it('keeps the canonical media path', () => {
    const parsed = partyMediaItemSchema.parse({
      ...item,
      artworkUrl: '/media/anime/5114/poster?w=96&r=2&e=1z',
    })
    expect(parsed.artworkUrl).toBe('/media/anime/5114/poster?w=96')
  })
})
