/**
 * Unit tests for the rows of the add-to-queue picker.
 *
 * @module domains/player/__tests__/utils/queue-add-picker
 */
import { toChapterEntries, toEpisodeEntries } from '@player/utils/queue-add'
import { describe, expect, it } from 'vitest'

describe('picker entries', () => {
  it('turns episodes into rows that carry their queue item', () => {
    const [entry] = toEpisodeEntries(
      { kind: 'anime', malId: 21, title: 'One Piece', artworkUrl: '/p.webp' },
      [{ number: 1, title: 'Romance Dawn', imageUrl: '/1.webp' }]
    )
    expect(entry).toMatchObject({
      key: 'episode:21:1',
      label: 'EP 1',
      title: 'Romance Dawn',
      item: {
        resourceId: 'episode:21:1',
        title: 'Romance Dawn',
        subtitle: 'One Piece',
        artworkUrl: '/1.webp',
      },
    })
  })

  it('turns chapters into rows in their own language', () => {
    const [entry] = toChapterEntries(
      { kind: 'manga', malId: 2, title: 'Berserk', mangaType: 'manga' },
      [{ id: '8', number: 1.5, language: 'en' }]
    )
    expect(entry).toMatchObject({
      key: 'manga:8',
      label: 'CH 1.5',
      title: 'Chapter 1.5',
      item: { payload: { language: 'en', mangaType: 'manga' } },
    })
  })
})
