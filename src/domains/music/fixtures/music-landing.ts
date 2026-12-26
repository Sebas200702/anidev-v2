/**
 * Sample payload of the music landing.
 *
 * @module domains/music/fixtures/music-landing
 */
import type { MusicCard, MusicLanding } from '@music/types'

const song: MusicCard = {
  id: 1,
  title: 'again',
  type: 'opening',
  typeCode: 'OP',
  artists: [{ id: 1, name: 'YUI', malId: null }],
  coverUrl: '/media/music/1/cover',
  audioUrl: '/media/music/1/audio',
  duration: 260,
  streams: [],
  anime: { malId: 5114, title: 'Fullmetal Alchemist: Brotherhood' },
  isPlayable: true,
}

export const musicLandingFixture: MusicLanding = {
  openings: [song],
  endings: [song],
  season: [song],
  anime: [
    {
      malId: 5114,
      title: 'Fullmetal Alchemist: Brotherhood',
      imageUrl: '/media/anime/5114/poster/large',
      total: 10,
      themes: [{ label: 'OP 1', song }],
    },
  ],
  years: [{ year: 2009, total: 1, lead: song }],
}
