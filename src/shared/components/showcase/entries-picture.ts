/**
 * Showcase entry for the shared blur-up image.
 *
 * @module shared/components/showcase/entries-picture
 */
import Picture from '@components/picture/picture.astro'
import {
  MEDIA_PLACEHOLDER_KINDS,
  toMediaPlaceholderTierUrl,
} from '@utils/media-placeholder'
import { SHOWCASE_SAMPLE_IMAGE } from './constants'
import type { ShowcaseEntry } from './types'

/** A `/media` URL the route rejects (400), so the image fails to load. */
const BROKEN_MEDIA_URL = '/media/anime/0/poster'

/** The LQIP image, with its loading hints and placeholder plate. */
export const pictureShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'picture',
    title: 'Picture',
    owner: 'shared',
    summary:
      'LQIP blur-up image with explicit intrinsics; no layout shift. The ' +
      'hatch plate shows while loading and stays when the image fails.',
    component: Picture,
    fixture: {
      imageUrl: SHOWCASE_SAMPLE_IMAGE,
      smallImageUrl: SHOWCASE_SAMPLE_IMAGE,
      alt: 'Sample artwork',
      imageStyles: 'w-full h-full rounded-md',
      aspectRatio: '427/600',
    },
    controls: [
      { name: 'imageUrl', label: 'Image URL', kind: 'text' },
      { name: 'smallImageUrl', label: 'Blur-up URL', kind: 'text' },
      { name: 'alt', label: 'Alt text', kind: 'text' },
      {
        name: 'aspectRatio',
        label: 'Aspect ratio',
        kind: 'text',
        placeholder: '427/600',
      },
      {
        name: 'sizing',
        label: 'Sizing',
        kind: 'select',
        options: ['fill', 'intrinsic'],
      },
      {
        name: 'fit',
        label: 'Fit',
        kind: 'select',
        options: [
          'object-cover object-center',
          'object-contain object-center',
          'object-contain object-bottom',
        ],
      },
      {
        name: 'loading',
        label: 'Loading',
        kind: 'select',
        options: ['lazy', 'eager'],
      },
      {
        name: 'fetchPriority',
        label: 'Fetch priority',
        kind: 'select',
        options: ['low', 'auto', 'high'],
      },
      {
        name: 'placeholder',
        label: 'Placeholder plate',
        kind: 'select',
        options: MEDIA_PLACEHOLDER_KINDS.map((kind) =>
          toMediaPlaceholderTierUrl(kind, 'card')
        ),
      },
      { name: 'isBanner', label: 'Banner (eager, 1920×1080)', kind: 'boolean' },
    ],
    presets: [
      { label: 'poster', values: { aspectRatio: '427/600', sizing: 'fill' } },
      {
        label: 'banner',
        values: { aspectRatio: '1920/1080', isBanner: 'true' },
      },
      {
        label: 'clear art',
        values: { fit: 'object-contain object-bottom', aspectRatio: '1/1' },
      },
      {
        label: 'failed image',
        values: { imageUrl: BROKEN_MEDIA_URL, smallImageUrl: BROKEN_MEDIA_URL },
      },
    ],
    stageClass: 'max-w-xs',
  },
]
