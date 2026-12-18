/**
 * Bare `/manga/:malId` resolver: infra failures are `degraded`, not 404.
 *
 * @module domains/manga/__tests__/utils/manga-page/resolve-bare-manga
 */
import { resolveBareManga } from '@manga/utils/manga-page/resolve-bare-manga'
import { DomainError, InfraError } from '@shared/errors/app-error'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

describe('resolveBareManga', () => {
  it('redirects to the canonical slug URL', async () => {
    const result = await resolveBareManga({
      malId: '2',
      load: async () => ({ slug: 'berserk' }),
    })
    expect(result).toEqual({ kind: 'redirect', location: '/manga/2/berserk' })
  })

  it('maps an infra failure to degraded', async () => {
    const result = await resolveBareManga({
      malId: '2',
      load: async () => {
        throw new InfraError('DB_ERROR' as never, 'db down')
      },
    })
    expect(result).toEqual({ kind: 'degraded' })
  })

  it('keeps a missing manga as not-found', async () => {
    const result = await resolveBareManga({
      malId: '2',
      load: async () => {
        throw new DomainError('MANGA_NOT_FOUND' as never, 'missing')
      },
    })
    expect(result).toEqual({ kind: 'not-found' })
  })

  it('rejects an invalid id without loading', async () => {
    const load = vi.fn()
    expect(await resolveBareManga({ malId: '-1', load })).toEqual({
      kind: 'not-found',
    })
    expect(load).not.toHaveBeenCalled()
  })
})
