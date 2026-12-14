/**
 * Unit tests for the add-to-queue request carried by button attributes.
 *
 * @module shared/__tests__/components/queue-add-request
 */
import { describe, expect, it } from 'vitest'
import {
  readQueueAddRequest,
  toQueueAddAttributes,
  type QueueAddRequest,
} from '@components/queue-add-button/request'

/** What the browser's `dataset` holds for the attributes. */
const toDataset = (request: QueueAddRequest): DOMStringMap =>
  Object.fromEntries(
    Object.entries(toQueueAddAttributes(request)).map(([name, value]) => [
      name
        .replace(/^data-/, '')
        .replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()),
      value,
    ])
  )

describe('queue add request', () => {
  it.each<QueueAddRequest>([
    {
      kind: 'music',
      audioUrl: '/media/music/7/audio',
      title: 'Idol',
      artist: 'YOASOBI',
      artworkUrl: '/cover.webp',
    },
    { kind: 'anime', malId: 52991, title: 'Frieren' },
    {
      kind: 'manga',
      malId: 2,
      title: 'Berserk',
      language: 'es-419',
      mangaType: 'manga',
    },
    {
      kind: 'episode',
      malId: 52991,
      number: 7,
      title: 'Like a Fairy Tale',
      animeTitle: 'Frieren',
    },
    {
      kind: 'chapter',
      malId: 2,
      chapterId: '118',
      number: 118.5,
      title: 'Berserk',
      language: 'en',
    },
  ])('round-trips a $kind request through the attributes', (request) => {
    expect(readQueueAddRequest(toDataset(request))).toEqual(request)
  })

  it('rejects a missing kind, an unknown kind or missing ids', () => {
    expect(readQueueAddRequest({})).toBeUndefined()
    expect(readQueueAddRequest({ queueAdd: 'video' })).toBeUndefined()
    expect(
      readQueueAddRequest({ queueAdd: 'anime', queueTitle: 'X' })
    ).toBeUndefined()
    expect(
      readQueueAddRequest({ queueAdd: 'music', queueTitle: 'X' })
    ).toBeUndefined()
    expect(
      readQueueAddRequest({
        queueAdd: 'chapter',
        queueMalId: '2',
        queueTitle: 'X',
      })
    ).toBeUndefined()
  })

  it('leaves out empty optional attributes', () => {
    const attributes = toQueueAddAttributes({
      kind: 'anime',
      malId: 1,
      title: 'Cowboy Bebop',
      artworkUrl: '',
    })
    expect(attributes).toEqual({
      'data-queue-add': 'anime',
      'data-queue-mal-id': '1',
      'data-queue-title': 'Cowboy Bebop',
    })
  })
})
