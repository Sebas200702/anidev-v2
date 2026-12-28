/**
 * Song page resolver: infra failures are `degraded`, never `not-found`.
 *
 * @module domains/music/__tests__/utils/music-page/resolve-song-page
 */
import { resolveSongPage } from '@music/utils/music-page'
import { DomainError, InfraError } from '@shared/errors/app-error'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

const infra = () => new InfraError('DB_ERROR' as never, 'db down')

describe('resolveSongPage', () => {
  it('renders the canonical slug', async () => {
    const result = await resolveSongPage({
      id: '5002',
      slug: 'gurenge',
      load: async () => ({ title: 'Gurenge' }),
    })
    expect(result).toMatchObject({ kind: 'ok', href: '/music/5002/gurenge' })
  })

  it('redirects a stale slug', async () => {
    const result = await resolveSongPage({
      id: '5002',
      slug: 'old',
      load: async () => ({ title: 'Gurenge' }),
    })
    expect(result).toEqual({
      kind: 'redirect',
      location: '/music/5002/gurenge',
    })
  })

  it('maps an infra failure to degraded', async () => {
    const result = await resolveSongPage({
      id: '5002',
      slug: 'gurenge',
      load: async () => {
        throw infra()
      },
    })
    expect(result).toEqual({ kind: 'degraded' })
  })

  it('keeps a missing song as not-found', async () => {
    const missing = vi.fn(async () => {
      throw new DomainError('MUSIC_NOT_FOUND' as never, 'missing')
    })
    expect(await resolveSongPage({ id: '9', load: missing })).toEqual({
      kind: 'not-found',
    })
    expect(await resolveSongPage({ id: '9', load: async () => null })).toEqual({
      kind: 'not-found',
    })
  })

  it('keeps a bad id as not-found without loading', async () => {
    const load = vi.fn()
    expect(await resolveSongPage({ id: 'abc', load })).toEqual({
      kind: 'not-found',
    })
    expect(load).not.toHaveBeenCalled()
  })

  it('redirects a v1 path to the canonical URL in one hop', async () => {
    const load = vi.fn(async () => ({ title: 'Bibitto Love' }))
    expect(await resolveSongPage({ id: 'Bibitto-Love_11397', load })).toEqual({
      kind: 'redirect',
      location: '/music/11397/bibitto-love',
    })
    expect(load).toHaveBeenCalledWith(11397)
  })

  it('redirects a v1 path to the bare id when the title has no slug', async () => {
    const result = await resolveSongPage({
      id: 'Old-Title_9',
      load: async () => ({ title: '   ' }),
    })
    expect(result).toEqual({ kind: 'redirect', location: '/music/9' })
  })

  it('keeps unknown v1 ids not-found and infra failures degraded', async () => {
    expect(
      await resolveSongPage({ id: 'Title_9', load: async () => null })
    ).toEqual({ kind: 'not-found' })
    const down = async () => {
      throw infra()
    }
    expect(await resolveSongPage({ id: 'Title_9', load: down })).toEqual({
      kind: 'degraded',
    })
  })

  it('ignores malformed v1 paths and ones with a slug segment', async () => {
    const load = vi.fn(async () => ({ title: 'Gurenge' }))
    for (const id of ['_9', 'Title_', 'Title_007', 'Title-9', 'abc']) {
      expect(await resolveSongPage({ id, load })).toEqual({ kind: 'not-found' })
    }
    expect(
      await resolveSongPage({ id: 'Title_9', slug: 'gurenge', load })
    ).toEqual({ kind: 'not-found' })
    expect(load).not.toHaveBeenCalled()
  })

  it('keeps canonical, bare and stale-slug requests as before', async () => {
    const load = async () => ({ title: 'Gurenge' })
    const canonical = { kind: 'redirect', location: '/music/5002/gurenge' }
    expect(await resolveSongPage({ id: '5002', load })).toEqual(canonical)
    expect(await resolveSongPage({ id: '5002', slug: 'x_1', load })).toEqual(
      canonical
    )
    expect(
      await resolveSongPage({ id: '9', load: async () => ({ title: '   ' }) })
    ).toMatchObject({ kind: 'ok', href: '/music/9' })
  })
})
