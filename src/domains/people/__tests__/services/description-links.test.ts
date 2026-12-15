import { beforeEach, describe, expect, it, vi } from 'vitest'

const resolveRefs = vi.hoisted(() => vi.fn())
const store = vi.hoisted(() => new Map<string, unknown>())

vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
}))
vi.mock('@people/repositories/description-links', () => ({
  descriptionLinksRepository: { resolveRefs },
}))
vi.mock('@lib/cache', () => ({
  cacheGet: vi.fn(async (key: string) => store.get(key)),
  cacheSet: vi.fn(async (key: string, value: unknown) => {
    store.set(key, value)
  }),
  withStaleCache: vi.fn(
    async ({
      key,
      getCache,
      setCache,
      compute,
    }: {
      key: string
      getCache: () => Promise<unknown>
      setCache: (key: string, value: unknown) => Promise<void>
      compute: () => Promise<unknown>
    }) => {
      const hit = await getCache()
      if (hit !== undefined) return { value: hit, isStale: false }
      const value = await compute()
      await setCache(key, value)
      return { value, isStale: false }
    }
  ),
}))

import { MAX_DESCRIPTION_LINK_REFS } from '@people/constants'
import { descriptionLinksService } from '@people/services/description-links'

const TEXT =
  '[Nendou](https://anilist.co/character/90108) [Bebop](https://myanimelist.net/anime/1/x) [ext](https://example.com)'

describe('descriptionLinksService.resolve', () => {
  beforeEach(() => {
    store.clear()
    resolveRefs.mockReset()
    resolveRefs.mockResolvedValue([
      {
        kind: 'character',
        provider: 'anilist',
        refId: '90108',
        id: 7,
        name: 'Nendou, Yuu',
      },
      {
        kind: 'anime',
        provider: 'mal',
        refId: '1',
        id: 1,
        name: 'Cowboy Bebop',
      },
    ])
  })

  it('maps refs to canonical slug paths with one batched lookup', async () => {
    const links = await descriptionLinksService.resolve('character:5', TEXT)
    expect(links).toEqual({
      'anilist:character:90108': '/character/7/yuu-nendou',
      'mal:anime:1': '/anime/1/cowboy-bebop',
    })
    expect(resolveRefs).toHaveBeenCalledTimes(1)
    expect(resolveRefs).toHaveBeenCalledWith([
      { provider: 'anilist', kind: 'character', id: 90108 },
      { provider: 'mal', kind: 'anime', id: 1 },
    ])
  })

  it('serves the second call from the cache', async () => {
    await descriptionLinksService.resolve('character:5', TEXT)
    await descriptionLinksService.resolve('character:5', TEXT)
    expect(resolveRefs).toHaveBeenCalledTimes(1)
  })

  it('does not query or cache text without entity links', async () => {
    expect(
      await descriptionLinksService.resolve(
        'character:5',
        'plain [x](https://a.test)'
      )
    ).toEqual({})
    expect(resolveRefs).not.toHaveBeenCalled()
    expect(store.size).toBe(0)
  })

  it('degrades to no resolutions when the lookup fails', async () => {
    resolveRefs.mockRejectedValue(new Error('db down'))
    expect(await descriptionLinksService.resolve('character:5', TEXT)).toEqual(
      {}
    )
  })

  it('resolves at most MAX_DESCRIPTION_LINK_REFS distinct refs', async () => {
    const text = Array.from(
      { length: MAX_DESCRIPTION_LINK_REFS + 50 },
      (_, i) => `[a](https://myanimelist.net/anime/${i + 1}/x)`
    ).join(' ')
    resolveRefs.mockResolvedValue([])
    await descriptionLinksService.resolve('character:9', text)
    const refs = resolveRefs.mock.calls[0][0] as { id: number }[]
    expect(refs).toHaveLength(MAX_DESCRIPTION_LINK_REFS)
    expect(refs[0].id).toBe(1)
  })
})
