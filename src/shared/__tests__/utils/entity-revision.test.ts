import { beforeEach, describe, expect, it } from 'vitest'
import {
  dropEntityRevisions,
  getEntityRevision,
  loadEntityRevisions,
  restampMediaUrls,
} from '@utils/entity-revision'
import { withMediaRevision } from '@utils/media-revision'

const row = (entityId: number, revision: number, entityType = 'anime') => ({
  entityType,
  entityId,
  revision,
})

beforeEach(() => dropEntityRevisions())

describe('URLs while the registry is not loaded', () => {
  it('carry no entity revision', () => {
    expect(withMediaRevision('/media/anime/1/poster')).toBe(
      '/media/anime/1/poster?r=2'
    )
    expect(getEntityRevision('anime', 1)).toBeUndefined()
  })
})

describe('URLs once loaded', () => {
  beforeEach(() => loadEntityRevisions([row(1, 71)], { isFull: true }))

  it('carry the revision of the entity, 0 when nothing changed', () => {
    expect(withMediaRevision('/media/anime/1/slug/poster?w=96')).toBe(
      '/media/anime/1/slug/poster?w=96&r=2&e=1z'
    )
    expect(withMediaRevision('/media/anime/2/poster')).toBe(
      '/media/anime/2/poster?r=2&e=0'
    )
  })

  it.each([
    '/media/music/1/cover',
    '/media/anime/1/poster?v=abc',
    '/media/placeholders/x.svg',
  ])('leave %s without one', (url) => {
    expect(withMediaRevision(url)).not.toContain('e=')
  })

  it('never go back on an incremental load', () => {
    loadEntityRevisions([row(1, 5)], { isFull: false })
    expect(getEntityRevision('anime', 1)).toBe(71)
  })

  it('rewrite the URLs a cached payload kept', () => {
    const cached = JSON.stringify({
      old: '/media/anime/1/poster?r=2&e=3',
      none: '/media/anime/2/banner?w=96&r=2',
      themed: '/media/anime/1/clearlogo?r=2&e=3&on=light',
      named: '/media/anime/1/poster?v=abc&r=2',
      song: '/media/music/1/cover?r=2',
      text: 'no url here r=2',
    })
    expect(JSON.parse(restampMediaUrls(cached))).toEqual({
      old: '/media/anime/1/poster?r=2&e=1z',
      none: '/media/anime/2/banner?w=96&r=2&e=0',
      themed: '/media/anime/1/clearlogo?r=2&e=1z&on=light',
      named: '/media/anime/1/poster?v=abc&r=2',
      song: '/media/music/1/cover?r=2',
      text: 'no url here r=2',
    })
  })

  it('leave a stored path canonical', () => {
    const stored = JSON.stringify({ avatar: '/media/anime/1/banner' })
    expect(restampMediaUrls(stored)).toBe(stored)
  })
})
