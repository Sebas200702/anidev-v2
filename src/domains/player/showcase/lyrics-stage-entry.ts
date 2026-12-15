/**
 * Showcase entry of the lyric view (LyricsStage).
 *
 * @module domains/player/showcase/lyrics-stage-entry
 */
import LyricsStageShowcase from '@player/components/LyricsStage/LyricsStageShowcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { lyricsStageFixture } from '../fixtures'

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
    {
      name: 'status',
      label: 'Status',
      kind: 'select',
      options: ['ready', 'loading', 'empty', 'error'],
    },
    { name: 'isSynced', label: 'Synced', kind: 'boolean' },
    { name: 'isPending', label: 'Aligning', kind: 'boolean' },
    { name: 'activeIndex', label: 'Active line', kind: 'number' },
    { name: 'offsetMs', label: 'Offset (ms)', kind: 'number' },
    { name: 'isFullscreen', label: 'Fullscreen size', kind: 'boolean' },
    {
      name: 'hasBackdrop',
      label: 'Blurred backdrop (anime background, then cover)',
      kind: 'boolean',
    },
    {
      name: 'karaoke',
      label: 'Karaoke header (animeId picks the backdrop)',
      kind: 'json',
    },
    { name: 'layers', label: 'Layers', kind: 'json' },
    {
      name: 'lyricsStyle.font',
      label: 'Font',
      kind: 'select',
      options: ['default', 'serif', 'mono'],
    },
    {
      name: 'lyricsStyle.size',
      label: 'Size scale (0.8-1.6)',
      kind: 'number',
    },
    {
      name: 'lyricsStyle.weight',
      label: 'Weight',
      kind: 'select',
      options: ['400', '500', '600', '700', '800'],
    },
    {
      name: 'lyricsStyle.activeColor',
      label: 'Sung line color',
      kind: 'select',
      options: ['white', 'gray', 'yellow', 'brand', 'green'],
    },
    {
      name: 'lyricsStyle.inactiveColor',
      label: 'Other lines color',
      kind: 'select',
      options: ['white', 'gray', 'yellow', 'brand', 'green'],
    },
    {
      name: 'lyricsStyle.translationSize',
      label: 'Translation scale',
      kind: 'number',
    },
    {
      name: 'lyricsStyle.translationColor',
      label: 'Translation color',
      kind: 'select',
      options: ['white', 'gray', 'yellow', 'brand', 'green'],
    },
    { name: 'syncPlan', label: 'Word-sync plan', kind: 'json' },
  ],
  presets: [
    { label: 'line highlight', values: { activeIndex: '1' } },
    { label: 'long line, wraps', values: { activeIndex: '3' } },
    { label: 'kana + CJK line', values: { activeIndex: '5' } },
  ],
  stageClass: 'max-w-3xl',
}
