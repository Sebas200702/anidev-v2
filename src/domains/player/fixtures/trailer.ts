/**
 * Trailer item fixture.
 *
 * @module domains/player/fixtures/trailer
 */
import type { TrailerItem } from '@player/types'

/** Trailer item with own artwork (nothing is requested from YouTube before play). */
export const trailerItemFixture: TrailerItem = {
  uid: 'showcase-trailer-1',
  kind: 'trailer',
  resourceId: 'trailer:tR8YH0G67Rk',
  title: 'Official trailer',
  subtitle: 'Sousou no Frieren',
  artworkUrl: '/media/music/1/cover?w=640',
  durationSeconds: 90,
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { youtubeId: 'tR8YH0G67Rk' },
}
