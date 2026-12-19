/**
 * Showcase entry of the lyric view (LyricsStage).
 *
 * @module domains/player/showcase/lyrics-stage-entry
 */
import LyricsStageShowcase from '@player/components/LyricsStage/lyrics-stage-showcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { lyricsStageFixture } from '@player/fixtures'
import {
  numberControl,
  jsonControl,
  booleanControl,
  selectControl,
} from './controls'

/** Lyric-first face of the audio dock, with its style controls. */
export const lyricsStageEntry: ShowcaseEntry = {
  slug: 'lyrics-stage',
  title: 'LyricsStage',
  owner: 'player',
  summary:
    'Lyric-first face of the audio dock: language toggles, timing offset, synced line (optional per-word fill), plain text, aligning note, empty and error states.',
  component: LyricsStageShowcase,
  fixture: {
    ...lyricsStageFixture,
    isFullscreen: true,
    hasBackdrop: true,
    karaoke: {
      title: 'Anytime Anywhere',
      artist: 'milet',
      series: 'Sousou no Frieren',
      themeLabel: 'ED 1',
      animeId: 52991,
    },
  },
  controls: [
    selectControl('status', 'Status', ['ready', 'loading', 'empty', 'error']),
    booleanControl('isSynced', 'Synced'),
    booleanControl('isPending', 'Aligning'),
    numberControl('activeIndex', 'Active line'),
    numberControl('offsetMs', 'Offset (ms)'),
    booleanControl('isFullscreen', 'Fullscreen size'),
    booleanControl(
      'hasBackdrop',
      'Blurred backdrop (anime background, then cover)'
    ),
    jsonControl('karaoke', 'Karaoke header (animeId picks the backdrop)'),
    jsonControl('layers', 'Layers'),
    selectControl('lyricsStyle.font', 'Font', ['default', 'serif', 'mono']),
    numberControl('lyricsStyle.size', 'Size scale (0.8-1.6)'),
    selectControl('lyricsStyle.weight', 'Weight', [
      '400',
      '500',
      '600',
      '700',
      '800',
    ]),
    selectControl('lyricsStyle.activeColor', 'Sung line color', [
      'white',
      'gray',
      'yellow',
      'brand',
      'green',
    ]),
    selectControl('lyricsStyle.inactiveColor', 'Other lines color', [
      'white',
      'gray',
      'yellow',
      'brand',
      'green',
    ]),
    numberControl('lyricsStyle.translationSize', 'Translation scale'),
    selectControl('lyricsStyle.translationColor', 'Translation color', [
      'white',
      'gray',
      'yellow',
      'brand',
      'green',
    ]),
    jsonControl('syncPlan', 'Word-sync plan'),
  ],
  presets: [
    { label: 'line highlight', values: { activeIndex: '1' } },
    { label: 'long line, wraps', values: { activeIndex: '3' } },
    { label: 'kana + CJK line', values: { activeIndex: '5' } },
  ],
  stageClass: 'max-w-3xl',
}
