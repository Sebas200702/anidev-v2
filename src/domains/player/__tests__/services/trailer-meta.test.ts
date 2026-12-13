/**
 * Tests for the YouTube title lookup of pasted trailers.
 *
 * @module domains/player/__tests__/services/trailer-meta
 */
import {
  buildOEmbedUrl,
  createTrailerMetaStore,
  fetchTrailerMeta,
  parseOEmbed,
} from '@player/services/trailer-meta'
import { describe, expect, it, vi } from 'vitest'

describe('parseOEmbed', () => {
  it('reads the title and the channel', () => {
    expect(parseOEmbed({ title: ' Tráiler ', author_name: 'TOHO' })).toEqual({
      title: 'Tráiler',
      author: 'TOHO',
    })
  })

  it('rejects answers without a title', () => {
    expect(parseOEmbed({ author_name: 'x' })).toBeUndefined()
    expect(parseOEmbed(null)).toBeUndefined()
    expect(parseOEmbed({ title: '   ' })).toBeUndefined()
  })
})

describe('buildOEmbedUrl', () => {
  it('asks for the watch page of the video, never a thumbnail', () => {
    const url = new URL(buildOEmbedUrl('tR8YH0G67Rk'))
    expect(url.origin).toBe('https://www.youtube.com')
    expect(url.pathname).toBe('/oembed')
    expect(url.searchParams.get('url')).toBe(
      'https://www.youtube.com/watch?v=tR8YH0G67Rk'
    )
    expect(url.searchParams.get('format')).toBe('json')
  })
})

describe('fetchTrailerMeta', () => {
  it('returns the parsed metadata', async () => {
    const fetcher = vi.fn(async () =>
      Response.json({ title: 'Frieren PV', author_name: 'TOHO' })
    )
    await expect(fetchTrailerMeta('tR8YH0G67Rk', fetcher)).resolves.toEqual({
      title: 'Frieren PV',
      author: 'TOHO',
    })
  })

  it('returns undefined when the lookup fails or is refused', async () => {
    const refused = async () => new Response('', { status: 401 })
    const broken = async () => {
      throw new Error('offline')
    }
    await expect(fetchTrailerMeta('a', refused)).resolves.toBeUndefined()
    await expect(fetchTrailerMeta('a', broken)).resolves.toBeUndefined()
  })
})

describe('trailer meta store', () => {
  it('looks a video up once, however many times it is requested', async () => {
    const fetcher = vi.fn(async () => Response.json({ title: 'PV' }))
    const store = createTrailerMetaStore(fetcher)
    await Promise.all([store.getState().load('x'), store.getState().load('x')])
    await store.getState().load('x')
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(store.getState().byId.x?.title).toBe('PV')
  })

  it('does not retry a failed lookup in the same session', async () => {
    const fetcher = vi.fn(async () => new Response('', { status: 500 }))
    const store = createTrailerMetaStore(fetcher)
    await store.getState().load('y')
    await store.getState().load('y')
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(store.getState().byId.y).toBeUndefined()
  })
})
