/**
 * Showcase entries of the image enhancement controls.
 *
 * @module domains/player/showcase/enhance-entries
 * @remarks
 * One entry per control, all rendered by `EnhanceShowcase` with a `variant`.
 * The live ENHANCE ticket is in the episode and manga bars on their pages.
 */
import EnhanceShowcase from '@player/components/EnhanceSettings/EnhanceShowcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { episodeItemFixture } from '../fixtures'

const artwork = episodeItemFixture.artworkUrl

/** ENHANCE ticket and menu, image settings panel and over-video overlays. */
export const enhanceShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'enhance-ticket',
    title: 'EnhanceTicket',
    owner: 'player',
    summary:
      'ENHANCE ticket: "Off" while off, the filter name with a brand outline while on. The menu lists Off, quick presets, filters, a hint for low-resolution video and the link to the image settings; it opens downward (upward in fullscreen). Unsupported devices see every row disabled with the reason.',
    component: EnhanceShowcase,
    fixture: { variant: 'menu', sourceHeight: 720 },
    controls: [
      {
        name: 'variant',
        label: 'State',
        kind: 'select',
        options: ['ticket', 'ticket-on', 'menu', 'menu-unsupported'],
      },
      { name: 'sourceHeight', label: 'Source height (p)', kind: 'number' },
    ],
    stageClass: 'max-w-xl',
  },
  {
    slug: 'enhance-settings',
    title: 'EnhanceSettings',
    owner: 'player',
    summary:
      'Preferencias · Imagen: preset, six upscalers, cleanup levels, output resolution, performance readout and opt-in auto-disable. On a device that cannot run the filters every control is disabled and the banner says why.',
    component: EnhanceShowcase,
    fixture: { variant: 'panel' },
    controls: [
      {
        name: 'variant',
        label: 'Device',
        kind: 'select',
        options: ['panel', 'panel-unsupported'],
      },
    ],
    stageClass: 'max-w-2xl',
  },
  {
    slug: 'enhance-overlays',
    title: 'EnhanceOverlays',
    owner: 'player',
    summary:
      'Optional performance readout and the frame-drop notices over the video: a warning with a turn-off action, and the message after the opt-in auto-disable.',
    component: EnhanceShowcase,
    fixture: { variant: 'readout', artworkUrl: artwork },
    controls: [
      {
        name: 'variant',
        label: 'State',
        kind: 'select',
        options: ['readout', 'slow', 'auto-disabled'],
      },
    ],
    stageClass: 'max-w-3xl',
  },
]
