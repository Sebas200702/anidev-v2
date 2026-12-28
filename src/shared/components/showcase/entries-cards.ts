/**
 * Showcase entries of the card details and the person card.
 *
 * @module shared/components/showcase/entries-cards
 */
import { MediaRow } from '@components/media-row'
import { PortraitCard } from '@components/portrait-card'
import { ScoreCorner } from '@components/score-corner'
import type { ShowcaseEntry } from './types'

/** Details shared by the catalog cards. */
export const cardShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'score-corner',
    title: 'ScoreCorner',
    owner: 'shared',
    summary: 'Score of a cover: stepped corner or square chip.',
    component: ScoreCorner,
    fixture: { score: 9.24, size: 'lg' },
    controls: [
      { name: 'score', label: 'Score', kind: 'text' },
      { name: 'size', label: 'Size', kind: 'select', options: ['lg', 'sm'] },
      {
        name: 'shape',
        label: 'Shape',
        kind: 'select',
        options: ['corner', 'chip'],
      },
    ],
    presets: [
      { label: 'small', values: { size: 'sm' } },
      { label: 'chip', values: { shape: 'chip' } },
    ],
    stageClass:
      'border-border relative mx-auto h-48 w-32 overflow-hidden rounded-lg border bg-surface-raised',
  },
  {
    slug: 'portrait-card',
    title: 'PortraitCard',
    owner: 'shared',
    summary: 'A character, artist or staff member as a portrait card.',
    component: PortraitCard,
    fixture: {
      name: 'Frieren',
      badge: 'Main',
      imageUrl: '/placeholder.webp',
      footerLabel: 'Japanese',
      footerText: 'Atsumi Tanezaki',
    },
    controls: [
      { name: 'name', label: 'Name', kind: 'text' },
      { name: 'badge', label: 'Badge', kind: 'text' },
      {
        name: 'nameSize',
        label: 'Name size',
        kind: 'select',
        options: ['md', 'sm'],
      },
      { name: 'imageUrl', label: 'Image URL', kind: 'text' },
      { name: 'footerLabel', label: 'Footer label', kind: 'text' },
      { name: 'footerText', label: 'Footer text', kind: 'text' },
      { name: 'cornerImageUrl', label: 'Corner portrait URL', kind: 'text' },
    ],
    presets: [{ label: 'no image', values: { imageUrl: '' } }],
    stageClass: 'mx-auto flex w-44',
  },
  {
    slug: 'media-row',
    title: 'MediaRow',
    owner: 'shared',
    summary: 'The list view of a portrait or poster card.',
    component: MediaRow,
    fixture: {
      title: 'Edward Elric',
      href: '/search/characters',
      badge: 'Main',
      meta: 'Fullmetal Alchemist: Brotherhood',
      imageUrl: '/placeholder.webp',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'badge', label: 'Badge', kind: 'text' },
      { name: 'meta', label: 'Meta', kind: 'text' },
      { name: 'imageUrl', label: 'Image URL', kind: 'text' },
      { name: 'spine', label: 'Manga spine', kind: 'boolean' },
    ],
    presets: [{ label: 'no image', values: { imageUrl: '' } }],
    stageClass: 'max-w-xl',
  },
]
