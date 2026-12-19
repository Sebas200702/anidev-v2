/**
 * Controls and the card-entry factory shared by the search row showcase
 * entries.
 *
 * @module domains/search/showcase/entries-rows-shared
 */
import type { ShowcaseControl, ShowcaseEntry } from '@components/showcase'

export const rowControls: readonly ShowcaseControl[] = [
  { name: 'row.title', label: 'Title', kind: 'text' },
  { name: 'row.subtitle', label: 'Second line', kind: 'text' },
  { name: 'row.meta', label: 'Facts', kind: 'text' },
  { name: 'row.imageUrl', label: 'Image URL', kind: 'text' },
  { name: 'row.href', label: 'Link', kind: 'text' },
]

export const songControls: readonly ShowcaseControl[] = [
  { name: 'row.badge', label: 'Badge', kind: 'select', options: ['OP', 'ED'] },
  { name: 'row.audioUrl', label: 'Audio URL', kind: 'text' },
  { name: 'row.streams', label: 'Store links', kind: 'json' },
]

interface CardOptions {
  slug: string
  title: string
  summary: string
  component: ShowcaseEntry['component']
  row: object
  load: ShowcaseEntry['load']
  extra: readonly ShowcaseControl[]
  stageClass: string
}

export const card = ({
  slug,
  title,
  summary,
  component,
  row,
  load,
  extra,
  stageClass,
}: CardOptions): ShowcaseEntry => ({
  slug,
  title,
  owner: 'search',
  summary,
  component,
  fixture: { row },
  load,
  controls: [...rowControls, ...extra],
  presets: [{ label: 'no image', values: { 'row.imageUrl': '' } }],
  stageClass,
})
