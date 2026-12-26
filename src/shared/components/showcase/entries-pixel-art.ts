/**
 * Showcase entries for the pixel emblems and scenes.
 *
 * @module shared/components/showcase/entries-pixel-art
 */
import { PIXEL_EMBLEMS, PixelEmblem } from '@components/pixel-emblem'
import { PIXEL_SCENES, PixelScene } from '@components/pixel-scene'
import type { ShowcaseEntry } from './types'

/** The pixel art used by section headings and empty or information states. */
export const pixelArtShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'pixel-emblem',
    title: 'PixelEmblem',
    owner: 'shared',
    summary: '16x16 emblem of a section heading, in brand and neutral tones.',
    component: PixelEmblem,
    fixture: { name: 'star', class: 'size-16' },
    controls: [
      {
        name: 'name',
        label: 'Emblem',
        kind: 'select',
        options: PIXEL_EMBLEMS,
      },
    ],
  },
  {
    slug: 'pixel-scene',
    title: 'PixelScene',
    owner: 'shared',
    summary: 'Pixel illustration inlined so it follows the page tokens.',
    component: PixelScene,
    fixture: { name: 'no-results' },
    controls: [
      {
        name: 'name',
        label: 'Scene',
        kind: 'select',
        options: Object.keys(PIXEL_SCENES),
      },
    ],
    stageClass: 'max-w-lg',
  },
]
