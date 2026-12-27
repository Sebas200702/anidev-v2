import { beforeEach, describe, expect, it } from 'vitest'
import {
  dropEntityRevisions,
  getEntityRevision,
  getOwnEntityRevision,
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
  const baseline = (revision: number) => row(0, revision, '*')

  beforeEach(() =>
    loadEntityRevisions([baseline(36), row(1, 71)], { isFull: true })
  )

  it('carry the revision of the entity, the baseline when nothing changed', () => {
    expect(withMediaRevision('/media/anime/1/slug/poster?w=96')).toBe(
      '/media/anime/1/slug/poster?w=96&r=2&e=1z'
    )
    expect(withMediaRevision('/media/anime/2/poster')).toBe(
      '/media/anime/2/poster?r=2&e=10'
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
      none: '/media/anime/2/banner?w=96&r=2&e=10',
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

  it('tell an entity with its own number from the baseline', () => {
    expect(getOwnEntityRevision('anime', 1)).toBe(71)
    expect(getOwnEntityRevision('anime', 2)).toBeUndefined()
  })

  it('forget entity numbers when the registry is installed again', () => {
    loadEntityRevisions([baseline(500)], { isFull: false })
    expect(getEntityRevision('anime', 1)).toBe(500)
  })
})

describe('a registry without its baseline', () => {
  it('is not used: a half-installed one tracks only some tables', () => {
    loadEntityRevisions([row(1, 71)], { isFull: true })
    expect(getEntityRevision('anime', 1)).toBeUndefined()
    expect(withMediaRevision('/media/anime/1/poster')).not.toContain('e=')
  })
})
