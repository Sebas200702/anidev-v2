/**
 * Fixtures for the player showcase entries and tests.
 *
 * @module domains/player/fixtures
 */
import type { EpisodeDockBarViewProps } from '@player/components/EpisodeDockBar/EpisodeDockBarView'
import type { EpisodeItem, MediaItem } from '@player/types'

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
    label: 'TEMA · YOASOBI',
    artworkUrl: '/media/music/1/cover?w=160',
    isCurrent: true,
  },
  upcoming: [
    {
      uid: 'q2',
      title: 'Haru',
      label: 'TEMA · Yorushika',
      artworkUrl: '/media/music/2/cover?w=160',
    },
    {
      uid: 'q3',
      title: 'Anytime Anywhere',
      label: 'TEMA · milet',
      artworkUrl: '/media/music/3/cover?w=160',
    },
  ],
  history: [
    {
      uid: 'q0',
      title: 'bliss',
      label: 'TEMA',
      isHistory: true,
    },
  ],
  summary: '4 ítems · 12:40',
}

/** Episode 3 of Sousou no Frieren, as an episode page would dock it. */
export const episodeItemFixture: EpisodeItem = {
  uid: 'episode:52991:3',
  kind: 'episode',
  resourceId: 'episode:52991:3',
  title: 'Un viaje de verdad',
  subtitle: 'Sousou no Frieren',
  artworkUrl: '/media/music/1/cover?w=640',
  transition: { crossfadeSeconds: 0, autoAdvance: false },
  payload: { malId: 52991, episodeId: '1', number: 3 },
}

/** The next episode's card data. */
export const nextEpisodeFixture = {
  href: '/anime/52991/episode/4',
  number: 4,
  title: 'La magia de matar',
  imageUrl: '/media/music/2/cover?w=160',
}

const noop = () => {}

/** Props of the docked episode bar (handlers are no-ops). */
export const episodeBarFixture: EpisodeDockBarViewProps = {
  headline: 'Sousou no Frieren · E03 — Un viaje de verdad',
  detail: 'Apertura · saltar a 01:36',
  status: 'playing',
  position: 55,
  duration: 1440,
  positionLabel: '00:55',
  durationLabel: '24:00',
  sections: [0.067, 0.933],
  skippable: [0],
  activeSection: 0,
  tickets: {
    languageValue: 'SUB · ES',
    qualityValue: '720P',
    language: {
      languages: [
        { kind: 'sub', language: 'es', label: 'Español', sources: [1] },
        { kind: 'dub', language: 'es', label: 'Español latino', sources: [2] },
      ],
      selectedKey: 'sub:es',
      subtitles: [],
      subtitleLanguage: null,
      servers: [],
      activeServerId: null,
      onSelectLanguage: noop,
      onSelectSubtitle: noop,
      onSelectServer: noop,
    },
    quality: { heights: [1080, 720, 360], quality: 720, onSelect: noop },
    rate: { rate: 1, onSelect: noop },
  },
  isMuted: false,
  canPrevious: true,
  canNext: true,
  canPip: true,
  onToggle: noop,
  onSeek: noop,
  onPrevious: noop,
  onNext: noop,
  onToggleMute: noop,
  onPip: noop,
  onFullscreen: noop,
}
