/**
 * Discreet image-search entry (S27, T37): compact popover, drop only on the
 * bar, client-side thumbnail, clear link and disabled tabs.
 *
 * @module domains/search/__tests__/components/image-search-discreet
 */
import {
  IMAGE_CLEAR_HREF,
  POPOVER_HOST_CLASS,
} from '@search/components/search-bar/image-search/chip-logic'
import {
  createDropRouter,
  searchAndNavigate,
} from '@search/components/search-bar/image-search/panel-logic'
import {
  readThumbnail,
  saveThumbnail,
  thumbnailKey,
} from '@search/components/search-bar/image-search/thumbnail-store'
import {
  buildTabHref,
  imageDisabledTabs,
} from '@search/components/search-tabs/tab-links'
import { SEARCH_PAGE_TYPES } from '@search/constants'
import { imageSearchConfidentFixture } from '@search/fixtures'
import { buildSearchPath, parseSearchPath } from '@search/utils/search-url'
import { describe, expect, it, vi } from 'vitest'

const png = new File(['x'], 'a.png', { type: 'image/png' })
const txt = new File(['x'], 'a.txt', { type: 'text/plain' })

describe('popover host', () => {
  it('is anchored under the camera, right-aligned and compact', () => {
    expect(POPOVER_HOST_CLASS).toContain('top-full')
    expect(POPOVER_HOST_CLASS).toContain('right-0')
    expect(POPOVER_HOST_CLASS).not.toContain('inset-x-0')
    expect(POPOVER_HOST_CLASS).toMatch(/w-\[min\(2[0-3](\.\d+)?rem,100%\)\]/)
  })
})

describe('createDropRouter', () => {
  const bar = { contains: (n: unknown) => n === 'in-bar' }
  const event = (target: string, files: File[]) => ({
    target,
    preventDefault: vi.fn(),
    dataTransfer: { files, types: ['Files'], dropEffect: 'none' },
  })
  const setup = () => {
    const onFile = vi.fn()
    const onReject = vi.fn()
    const handlers = createDropRouter(() => [bar], {
      setDragging: vi.fn(),
      onFile,
      onReject,
    })
    return { onFile, onReject, handlers }
  }

  it('searches an image dropped on the bar', () => {
    const { onFile, handlers } = setup()
    handlers.onDrop(event('in-bar', [png]))
    expect(onFile).toHaveBeenCalledWith(png)
  })

  it('rejects a non-image dropped on the bar with a message', () => {
    const { onFile, onReject, handlers } = setup()
    handlers.onDrop(event('in-bar', [txt]))
    expect(onFile).not.toHaveBeenCalled()
    expect(onReject).toHaveBeenCalled()
  })

  it('ignores a drop elsewhere but still blocks the browser navigation', () => {
    const { onFile, onReject, handlers } = setup()
    const elsewhere = event('page', [png])
    handlers.onDrop(elsewhere)
    expect(onFile).not.toHaveBeenCalled()
    expect(onReject).not.toHaveBeenCalled()
    expect(elsewhere.preventDefault).toHaveBeenCalled()
  })
})

describe('thumbnail store', () => {
  const fake = () => {
    const data = new Map<string, string>()
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    }
  }

  it('saves a thumbnail by result id and reads it back', () => {
    const storage = fake()
    saveThumbnail('abc', 'data:image/webp;base64,AAA', storage)
    expect(storage.getItem(thumbnailKey('abc'))).toBe(
      'data:image/webp;base64,AAA'
    )
    expect(readThumbnail('abc', storage)).toBe('data:image/webp;base64,AAA')
  })

  it('returns null for an unknown id (shared link)', () => {
    expect(readThumbnail('nope', fake())).toBeNull()
  })

  it('never throws when storage is unavailable or full', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('quota')
      },
    }
    expect(() => saveThumbnail('a', 'x', broken)).not.toThrow()
    expect(readThumbnail('a', broken)).toBeNull()
    expect(readThumbnail('a', null)).toBeNull()
  })
})

describe('searchAndNavigate keeps the thumbnail before navigating', () => {
  it('saves under the result id, then navigates', async () => {
    const order: string[] = []
    await searchAndNavigate(
      { file: png, url: '' },
      {
        submit: async () => ({
          result: imageSearchConfidentFixture,
          id: 'abc',
        }),
        href: (id) => `/x/${id}`,
        saveThumbnail: (id) => void order.push(`save:${id}`),
        navigate: () => void order.push('navigate'),
      }
    )
    expect(order).toEqual(['save:abc', 'navigate'])
  })

  it('still navigates when saving the thumbnail fails', async () => {
    const navigate = vi.fn()
    const outcome = await searchAndNavigate(
      { file: png, url: '' },
      {
        submit: async () => ({
          result: imageSearchConfidentFixture,
          id: 'abc',
        }),
        href: (id) => `/x/${id}`,
        saveThumbnail: () => {
          throw new Error('boom')
        },
        navigate,
      }
    )
    expect(navigate).toHaveBeenCalled()
    expect(outcome).toEqual({ ok: true })
  })
})

describe('image chip clear link', () => {
  it('goes to the anime search without the image', () => {
    const parsed = parseSearchPath(['anime'])
    expect(parsed.ok && buildSearchPath(parsed.state)).toBe(IMAGE_CLEAR_HREF)
    expect(IMAGE_CLEAR_HREF).toBe('/search/anime')
  })
})

describe('disabled tabs with an image', () => {
  const state = {
    type: 'anime' as const,
    img: 'abc',
    genre: [],
    status: [],
    format: [],
    page: 1,
  }

  it('disables every catalog but anime', () => {
    const disabled = imageDisabledTabs()
    expect(disabled).not.toContain('anime')
    expect(disabled).toEqual(SEARCH_PAGE_TYPES.filter((t) => t !== 'anime'))
  })

  it('gives disabled tabs no href and keeps the others linked', () => {
    const disabled = imageDisabledTabs()
    expect(buildTabHref(state, 'manga', disabled)).toBeUndefined()
    expect(buildTabHref(state, 'all', disabled)).toBeUndefined()
    expect(buildTabHref(state, 'anime', disabled)).toContain('/search/anime')
  })

  it('text search keeps every tab linked', () => {
    const text = { ...state, img: undefined, q: 'x' }
    expect(buildTabHref(text, 'manga', undefined)).toContain('manga')
  })
})
