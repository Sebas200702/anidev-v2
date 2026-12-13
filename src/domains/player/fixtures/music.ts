/**
 * Music item and queue rows fixtures.
 *
 * @module domains/player/fixtures/music
 */
import type { MediaItem } from '@player/types'

/** Music item for track 1; its resource id matches the anime themes fixture. */
export const musicItemFixture: MediaItem = {
  uid: 'showcase-music-1',
  kind: 'music',
  resourceId: 'music:1',
  title: 'Yuusha',
  subtitle: 'YOASOBI',
  artworkUrl: '/media/music/1/cover?w=640',
  durationSeconds: 222,
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { musicId: 1, mode: 'audio' },
}

/** Queue rows of the showcase: one playing, two upcoming, one played. */
export const queueRowsFixture = {
  current: {
    uid: 'q1',
    title: 'Yuusha',
    label: 'SONG · YOASOBI',
    kind: 'music' as const,
    artworkUrl: '/media/music/1/cover?w=160',
    isCurrent: true,
  },
  upcoming: [
    {
      uid: 'q2',
      title: 'Haru',
      label: 'SONG · Yorushika',
      kind: 'music' as const,
      artworkUrl: '/media/music/2/cover?w=160',
    },
    {
      uid: 'q3',
      title: 'Anytime Anywhere',
      label: 'SONG · milet',
      kind: 'music' as const,
      artworkUrl: '/media/music/3/cover?w=160',
    },
  ],
  history: [
    {
      uid: 'q0',
      title: 'bliss',
      label: 'SONG',
      kind: 'music' as const,
      isHistory: true,
    },
  ],
  summary: '4 items · 12:40',
  isShuffle: false,
  repeat: 'off' as const,
  crossfadeSeconds: 4,
  canCrossfade: true,
}
