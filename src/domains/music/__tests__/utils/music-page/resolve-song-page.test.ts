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
})
