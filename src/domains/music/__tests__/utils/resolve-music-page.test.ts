/**
 * Song page resolver: canonical slug URL, redirects and 404.
 *
 * @module domains/music/__tests__/utils/resolve-music-page
 */
import { resolveMusicPage } from '@music/utils/resolve-music-page'
import { describe, expect, it, vi } from 'vitest'

const loadTitle = (title: string | null) =>
  vi.fn(async () => (title === null ? null : { title }))

describe('resolveMusicPage', () => {
  it('redirects the bare id to the canonical slug URL', async () => {
    const result = await resolveMusicPage({
      id: '5002',
      load: loadTitle('Gurenge'),
    })
    expect(result).toEqual({
      kind: 'redirect',
      location: '/music/5002/gurenge',
    })
  })

  it('redirects a wrong slug to the canonical one', async () => {
    const result = await resolveMusicPage({
      id: '5002',
      slug: 'old-title',
      load: loadTitle('Gurenge'),
    })
    expect(result).toEqual({
      kind: 'redirect',
      location: '/music/5002/gurenge',
    })
  })

  it('renders when the slug is the canonical one', async () => {
    const result = await resolveMusicPage({
      id: '5002',
      slug: 'gurenge',
      load: loadTitle('Gurenge'),
    })
    expect(result).toMatchObject({
      kind: 'ok',
      href: '/music/5002/gurenge',
      data: { title: 'Gurenge' },
    })
  })

  it('keeps /music/:id canonical when the title yields no slug', async () => {
    const bare = await resolveMusicPage({ id: '9', load: loadTitle('   ') })
    expect(bare).toMatchObject({ kind: 'ok', href: '/music/9' })
    const stale = await resolveMusicPage({
      id: '9',
      slug: 'x',
      load: loadTitle('   '),
    })
    expect(stale).toEqual({ kind: 'redirect', location: '/music/9' })
  })

  it('is not-found for a bad id, a missing song or a failing load', async () => {
    const load = loadTitle('Gurenge')
    expect(await resolveMusicPage({ id: 'abc', load })).toEqual({
      kind: 'not-found',
    })
    expect(await resolveMusicPage({ id: '0', load })).toEqual({
      kind: 'not-found',
    })
    expect(await resolveMusicPage({ id: '1', load: loadTitle(null) })).toEqual({
      kind: 'not-found',
    })
    const boom = vi.fn(async () => {
      throw new Error('db')
    })
    expect(await resolveMusicPage({ id: '1', load: boom })).toEqual({
      kind: 'not-found',
    })
  })
})
