/**
 * Showcase entries for the shared media components.
 *
 * @module shared/components/showcase/entries-media
 */
import ImageViewerDemo from '@components/image-viewer/showcase-demo.astro'
import Overlay from '@components/overlay/overlay.astro'
import { pictureShowcaseEntries } from './entries-picture'
import { SHOWCASE_SAMPLE_IMAGE } from './constants'
import type { ShowcaseEntry } from './types'

/** The gradient scrim, the image viewer and the blur-up image. */
export const mediaShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'overlay',
    title: 'Overlay',
    owner: 'shared',
    summary: 'Token-driven gradient scrim, shown over a sample image.',
    component: Overlay,
    fixture: {
      direction: 'up',
      fromColor: 'surface',
      viaColor: 'surface/60',
      viaInterval: '30%',
      toColor: 'transparent',
    },
    controls: [
      {
        name: 'direction',
        label: 'Direction',
        kind: 'select',
        options: ['up', 'down', 'left', 'right'],
      },
      {
        name: 'fromColor',
        label: 'From',
        kind: 'text',
        placeholder: 'surface',
      },
      {
        name: 'viaColor',
        label: 'Via',
        kind: 'text',
        placeholder: 'surface/60',
      },
      {
        name: 'viaInterval',
        label: 'Via stop',
        kind: 'text',
        placeholder: '30%',
      },
      {
        name: 'toColor',
        label: 'To',
        kind: 'text',
        placeholder: 'transparent',
      },
    ],
    presets: [
      {
        label: 'card scrim',
        values: { direction: 'up', viaColor: 'surface/60' },
      },
      {
        label: 'hero wash',
        values: { direction: 'right', viaColor: 'surface' },
      },
    ],
    stageClass:
      "relative aspect-video overflow-hidden rounded-md bg-cover bg-center bg-[url('/placeholder.webp')]",
  },
  {
    slug: 'image-viewer',
    title: 'ImageViewer',
    owner: 'shared',
    summary:
      'Full-screen dialog for a group of image links: zoom, pan, rotate, ' +
      'prev/next, download. Click a sample to open it.',
    component: ImageViewerDemo,
    fixture: {
      group: 'showcase-viewer',
      label: 'Image viewer',
      imageUrl: SHOWCASE_SAMPLE_IMAGE,
      count: 4,
      hasBrokenImage: false,
    },
    controls: [
      { name: 'label', label: 'Dialog label', kind: 'text' },
      { name: 'count', label: 'Images', kind: 'number', placeholder: '4' },
      { name: 'imageUrl', label: 'Image URL', kind: 'text' },
      {
        name: 'hasBrokenImage',
        label: 'Append a broken image',
        kind: 'boolean',
      },
    ],
    presets: [
      { label: 'single', values: { count: '1' } },
      { label: 'error state', values: { count: '2', hasBrokenImage: 'true' } },
    ],
    stageClass: 'max-w-xl',
  },
  ...pictureShowcaseEntries,
]
