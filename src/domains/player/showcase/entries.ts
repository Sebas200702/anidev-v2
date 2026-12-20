/**
 * Showcase entries of the player components.
 *
 * @module domains/player/showcase/entries
 * @remarks
 * `PlayerDock` is the real component (the shell docks onto it, so playing
 * from its page demonstrates the dock, the bar and the queue). The other
 * entries render the presentational views in flow with fixture data.
 */
import AudioDockBarShowcase from '@player/components/AudioDockBar/audio-dock-bar-showcase.astro'
import MiniPlayerShowcase from '@player/components/MiniPlayer/mini-player-showcase.astro'
import PlayerDock from '@player/components/player-dock/player-dock.astro'
import QueueColumnShowcase from '@player/components/QueueColumn/queue-column-showcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { musicItemFixture, queueRowsFixture } from '@player/fixtures'
import { castShowcaseEntries } from './cast-entries'
import { episodeShowcaseEntries } from './episode-entries'
import { episodeExtraShowcaseEntries } from './episode-extra-entries'
import { mangaShowcaseEntries } from './manga-entries'
import { musicShowcaseEntries } from './music-entries'
import { surfaceShowcaseEntries } from './surface-entries'
import { trailerShowcaseEntries } from './trailer-entries'
import { pageShowcaseEntries } from './page-entries'
import { volumeShowcaseEntries } from './volume-entries'
import {
  textControl,
  numberControl,
  booleanControl,
  selectControl,
  statusControl,
} from './controls'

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
      textControl('item.resourceId', 'Resource id'),
      numberControl('item.payload.musicId', 'Track id'),
      textControl('item.title', 'Title'),
      textControl('item.subtitle', 'Artist'),
      textControl('item.artworkUrl', 'Artwork'),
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
      textControl('title', 'Title'),
      textControl('subtitle', 'Artist'),
      textControl('lyricLine', 'Lyric line'),
      statusControl,
      booleanControl('isBusy', 'Buffering'),
      numberControl('progress', 'Progress (0-1)'),
      numberControl('width', 'Width (px, 240-560)'),
    ],
    stageClass: 'max-w-xl',
  },
  {
    slug: 'audio-dock-bar',
    title: 'AudioDockBar',
    owner: 'player',
    summary:
      'Docked music bar on the shared ControlBar: hero play, mono times, timeline, meta line with the settings summary, and the song icons (previous, next, volume, lyrics, audio/video, queue) before the gear.',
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
      isVideo: false,
      hasVideo: true,
      isSwitching: false,
      isBusy: false,
    },
    controls: [
      textControl('title', 'Title'),
      textControl('summary', 'Summary'),
      textControl('detail', 'Notice'),
      booleanControl('isLyricsVisible', 'Lyrics on'),
      booleanControl('isVideo', 'Video shown'),
      booleanControl('hasVideo', 'Has video'),
      booleanControl('isSwitching', 'Switching'),
      booleanControl('isBusy', 'Buffering'),
      textControl('artist', 'Artist'),
      statusControl,
      numberControl('position', 'Position (s)'),
      booleanControl('isMuted', 'Muted'),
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
      textControl('summary', 'Summary'),
      booleanControl('isShuffle', 'Shuffle'),
      selectControl('repeat', 'Repeat', ['off', 'all', 'one']),
      numberControl('crossfadeSeconds', 'Crossfade (s)'),
      booleanControl('canCrossfade', 'Has music'),
    ],
    stageClass: 'max-w-sm mt-0!',
  },
  ...musicShowcaseEntries,
  ...trailerShowcaseEntries,
  ...surfaceShowcaseEntries,
  ...mangaShowcaseEntries,
  ...episodeShowcaseEntries,
  ...castShowcaseEntries,
  ...episodeExtraShowcaseEntries,
  ...volumeShowcaseEntries,
  ...pageShowcaseEntries,
]
