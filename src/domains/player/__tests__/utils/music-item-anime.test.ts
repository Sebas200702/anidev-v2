/**
 * The music item builder carries the optional anime fields additively.
 *
 * @module domains/player/__tests__/utils/music-item-anime
 */
import { createMusicItem } from '@player/utils/music-item'
import { describe, expect, it } from 'vitest'

const audioUrl = '/media/music/12917/audio'

describe('createMusicItem anime fields', () => {
  it('stores animeId, animeTitle and themeLabel in the payload', () => {
    const item = createMusicItem({
      audioUrl,
      title: 'Nobody',
      animeId: 52991,
      animeTitle: 'Kaijuu 8-gou',
      themeLabel: 'ED',
    })
    expect(item?.kind === 'music' && item.payload).toMatchObject({
      musicId: 12917,
      animeId: 52991,
      animeTitle: 'Kaijuu 8-gou',
      themeLabel: 'ED',
    })
  })

  it('leaves the payload as before without them', () => {
    const item = createMusicItem({ audioUrl, title: 'Nobody' })
    expect(item?.kind === 'music' && item.payload).toEqual({
      musicId: 12917,
      mode: 'audio',
    })
  })
})
