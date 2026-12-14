/**
 * Showcase entries of the player components.
 *
 * @module domains/player/showcase/entries
 * @remarks
 * `PlayerDock` is the real component (the shell docks onto it, so playing
 * from its page demonstrates the dock, the bar and the queue). The other
 * entries render the presentational views in flow with fixture data.
 */
import AudioDockBarShowcase from '@player/components/AudioDockBar/AudioDockBarShowcase.astro'
import MiniPlayerShowcase from '@player/components/MiniPlayer/MiniPlayerShowcase.astro'
import PlayerDock from '@player/components/PlayerDock/PlayerDock.astro'
import QueueColumnShowcase from '@player/components/QueueColumn/QueueColumnShowcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { musicItemFixture, queueRowsFixture } from '../fixtures'
import { castShowcaseEntries } from './cast-entries'
import { enhanceShowcaseEntries } from './enhance-entries'
import { episodeShowcaseEntries } from './episode-entries'
import { episodeExtraShowcaseEntries } from './episode-extra-entries'
import { mangaShowcaseEntries } from './manga-entries'
import { musicShowcaseEntries } from './music-entries'
import { prefsShowcaseEntries } from './prefs-entries'
import { surfaceShowcaseEntries } from './surface-entries'
import { trailerShowcaseEntries } from './trailer-entries'
import { pageShowcaseEntries } from './page-entries'
import { volumeShowcaseEntries } from './volume-entries'

const statusControl = {
  name: 'status',
  label: 'Status',
  kind: 'select',
  options: ['playing', 'paused', 'loading', 'error'],
} as const

/** Player dock, mini-player, docked audio bar, queue column and trailer surfaces. */
export const playerShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'player-dock',
    title: 'PlayerDock',
    owner: 'player',
    summary:
      'Dock a page offers to the persistent player: artwork frame, audio bar slot and queue column. Press play, navigate away and the mini-player takes over.',
    component: PlayerDock,
    fixture: { item: musicItemFixture },
    controls: [
      { name: 'item.resourceId', label: 'Resource id', kind: 'text' },
      { name: 'item.payload.musicId', label: 'Track id', kind: 'number' },
      { name: 'item.title', label: 'Title', kind: 'text' },
      { name: 'item.subtitle', label: 'Artist', kind: 'text' },
      { name: 'item.artworkUrl', label: 'Artwork', kind: 'text' },
    ],
    stageClass: 'max-w-5xl mt-0!',
  },
  {
    slug: 'mini-player',
    title: 'MiniPlayer',
    owner: 'player',
    summary:
      'Floating card: clean artwork, title row and transport row. The live card is draggable, resizable from its corner (double click on the media toggles small / large) and snaps per preference.',
    component: MiniPlayerShowcase,
    fixture: {
      title: musicItemFixture.title,
      subtitle: musicItemFixture.subtitle,
      lyricLine: 'Sample active line',
      artworkUrl: musicItemFixture.artworkUrl,
      status: 'playing',
      progress: 0.25,
      width: 320,
      positionLabel: '00:55',
      durationLabel: '03:42',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'subtitle', label: 'Artist', kind: 'text' },
      { name: 'lyricLine', label: 'Lyric line', kind: 'text' },
      statusControl,
      { name: 'progress', label: 'Progress (0-1)', kind: 'number' },
      { name: 'width', label: 'Width (px, 240-560)', kind: 'number' },
    ],
    stageClass: 'max-w-xl',
  },
  {
    slug: 'audio-dock-bar',
    title: 'AudioDockBar',
    owner: 'player',
    summary:
      'Docked music bar on the shared ControlBar: hero play, mono times, timeline, meta line with the settings summary, and the song icons (previous, next, volume, lyrics, queue) before the gear.',
    component: AudioDockBarShowcase,
    fixture: {
      title: musicItemFixture.title,
      artist: musicItemFixture.subtitle,
      status: 'paused',
      position: 55,
      duration: 222,
      positionLabel: '00:55',
      durationLabel: '03:42',
      summary: 'Audio / v2 / Fade 4 s',
      queueCount: 4,
      isLyricsVisible: true,
      isMuted: false,
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'summary', label: 'Summary', kind: 'text' },
      { name: 'detail', label: 'Notice', kind: 'text' },
      { name: 'isLyricsVisible', label: 'Lyrics on', kind: 'boolean' },
      { name: 'artist', label: 'Artist', kind: 'text' },
      statusControl,
      { name: 'position', label: 'Position (s)', kind: 'number' },
      { name: 'isMuted', label: 'Muted', kind: 'boolean' },
    ],
    stageClass: 'max-w-3xl mt-0!',
  },
  {
    slug: 'queue-column',
    title: 'QueueColumn',
    owner: 'player',
    summary:
      'Editable side queue: shuffle, repeat and crossfade controls, the current item, what is next (drag grip, play next, remove) and the history, with generic rows. The live column in the shell reorders by drag and Alt+Up / Alt+Down.',
    component: QueueColumnShowcase,
    fixture: queueRowsFixture,
    controls: [
      { name: 'summary', label: 'Summary', kind: 'text' },
      { name: 'isShuffle', label: 'Shuffle', kind: 'boolean' },
      {
        name: 'repeat',
        label: 'Repeat',
        kind: 'select',
        options: ['off', 'all', 'one'],
      },
      { name: 'crossfadeSeconds', label: 'Crossfade (s)', kind: 'number' },
      { name: 'canCrossfade', label: 'Has music', kind: 'boolean' },
    ],
    stageClass: 'max-w-sm mt-0!',
  },
  ...musicShowcaseEntries,
  ...trailerShowcaseEntries,
  ...surfaceShowcaseEntries,
  ...mangaShowcaseEntries,
  ...episodeShowcaseEntries,
  ...castShowcaseEntries,
  ...enhanceShowcaseEntries,
  ...episodeExtraShowcaseEntries,
  ...prefsShowcaseEntries,
  ...volumeShowcaseEntries,
  ...pageShowcaseEntries,
]
