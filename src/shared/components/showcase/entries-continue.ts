/**
 * Showcase entries for the progress bar and the continue card.
 *
 * @module shared/components/showcase/entries-continue
 */
import ContinueCard from '@components/continue-card/continue-card.astro'
import ProgressBar from '@components/progress-bar/progress-bar.astro'
import type { ShowcaseEntry } from './types'

/** The thin progress bar and the "pick up where you stopped" card. */
export const continueShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'progress-bar',
    title: 'ProgressBar',
    owner: 'shared',
    summary:
      'Thin brand fill on a neutral track, exposed as a progressbar with its ' +
      'values. Clamped to 0 to 100.',
    component: ProgressBar,
    fixture: { percent: 40, label: 'Episode 4 progress', class: '' },
    controls: [
      { name: 'percent', label: 'Percent', kind: 'number', placeholder: '40' },
      { name: 'label', label: 'Label', kind: 'text' },
    ],
    presets: [
      { label: 'empty', values: { percent: '0' } },
      { label: 'half', values: { percent: '50' } },
      { label: 'almost done', values: { percent: '94' } },
      { label: 'out of range', values: { percent: '180' } },
    ],
    stageClass: 'w-72',
  },
  {
    slug: 'continue-card',
    title: 'ContinueCard',
    owner: 'shared',
    summary:
      'Resume card of the home "continue" section: wide art with progress, ' +
      'title and a mono line (episode and time left, or chapter and page). ' +
      'A list of chapters alone uses the row.',
    component: ContinueCard,
    fixture: {
      kind: 'anime',
      href: '/anime/1/episode/4',
      title: 'Cowboy Bebop',
      imageUrl: '',
      label: 'Episode 4',
      detail: '12 min left',
      duration: '24 min',
      layout: 'tile',
      percent: 40,
    },
    controls: [
      {
        name: 'kind',
        label: 'Catalog',
        kind: 'select',
        options: ['anime', 'manga'],
      },
      {
        name: 'layout',
        label: 'Layout',
        kind: 'select',
        options: ['tile', 'row'],
      },
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'label', label: 'Label', kind: 'text' },
      { name: 'detail', label: 'Detail', kind: 'text' },
      { name: 'duration', label: 'Duration', kind: 'text' },
      { name: 'percent', label: 'Percent', kind: 'number', placeholder: '40' },
      { name: 'imageUrl', label: 'Image URL', kind: 'text' },
      { name: 'href', label: 'Link', kind: 'text' },
    ],
    presets: [
      { label: 'anime', values: { kind: 'anime' } },
      {
        label: 'manga',
        values: {
          kind: 'manga',
          title: 'Monster',
          label: 'Chapter 12',
          detail: 'Page 7 of 20',
          duration: '',
          percent: '35',
          href: '/manga/1/chapter/12',
        },
      },
      { label: 'chapter list', values: { kind: 'manga', layout: 'row' } },
      { label: 'no image', values: { imageUrl: '' } },
      {
        label: 'long title',
        values: {
          title:
            'A very long title that has to wrap onto a second line and then clamp',
        },
      },
    ],
    stageClass: 'w-64',
  },
]
