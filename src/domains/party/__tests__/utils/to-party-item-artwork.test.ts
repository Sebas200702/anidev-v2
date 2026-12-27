import { describe, expect, it } from 'vitest'
import { toPartyItem } from '@party/utils/to-party-item'
import type { MediaItem } from '@player/types'

describe('toPartyItem artwork', () => {
  it('hands the room the canonical media path', () => {
    const item = {
      uid: 'u',
      kind: 'music',
      resourceId: 'music:1',
      title: 't',
      payload: {},
      transition: { crossfadeSeconds: 0, autoAdvance: true },
      artworkUrl: '/media/anime/1/poster?r=2',
    } as unknown as MediaItem
    expect(toPartyItem(item).artworkUrl).toBe('/media/anime/1/poster')
  })
})
