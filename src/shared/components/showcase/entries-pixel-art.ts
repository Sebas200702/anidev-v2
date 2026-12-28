/**
 * Showcase entries for the pixel emblems and scenes.
 *
 * @module shared/components/showcase/entries-pixel-art
 */
import { PIXEL_EMBLEMS, PixelEmblem } from '@components/pixel-emblem'
import {
  PIXEL_SCENES,
  PixelScene,
  PixelSceneFile,
  SCENE_FILES,
} from '@components/pixel-scene'
import type { ShowcaseEntry } from './types'

/** The pixel emblems and the large art of empty and information states. */
export const pixelArtShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'pixel-emblem',
    title: 'PixelEmblem',
    owner: 'shared',
    summary:
      '16x16 pixel emblem in brand and neutral tones; no heading draws it now.',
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
  {
    slug: 'pixel-scene-file',
    title: 'PixelSceneFile',
    owner: 'shared',
    summary: 'Pixel illustration drawn from its file, for every-page markup.',
    component: PixelSceneFile,
    fixture: { name: 'search' },
    controls: [
      {
        name: 'name',
        label: 'Scene',
        kind: 'select',
        options: Object.keys(SCENE_FILES),
      },
    ],
    stageClass: 'max-w-lg',
  },
]
