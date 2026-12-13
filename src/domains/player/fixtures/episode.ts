/**
 * Episode item, next-episode and bar fixtures.
 *
 * @module domains/player/fixtures/episode
 */
import type { EpisodeDockBarViewProps } from '@player/components/EpisodeDockBar/EpisodeDockBarView'
import type { EpisodeItem } from '@player/types'
import { enhanceTicketFixture } from './enhance'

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
        { kind: 'sub', language: 'es', label: 'Español', sources: ['1.a.sub'] },
        { kind: 'sub', language: 'en', label: 'English', sources: ['1.a.sub'] },
        {
          kind: 'hardsub',
          language: 'es',
          label: 'Español',
          sources: ['1.c.sub'],
        },
        {
          kind: 'dub',
          language: 'es',
          label: 'Español latino',
          sources: ['1.b.dub'],
        },
      ],
      selectedKey: 'sub:es',
      subtitles: [],
      subtitleLanguage: null,
      isSubtitleOff: false,
      originalLabel: 'Japonés',
      servers: [],
      activeServerId: null,
      onSelectLanguage: noop,
      onSelectSubtitle: noop,
      onSelectServer: noop,
    },
    quality: { heights: [1080, 720, 360], quality: 720, onSelect: noop },
    rate: { rate: 1, onSelect: noop },
    enhance: enhanceTicketFixture,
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
