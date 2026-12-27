/**
 * Showcase entries for the people domain's chart components.
 *
 * @module domains/people/showcase/entries
 * @remarks Fixture-only: both components receive plain data from the page.
 *
 * @see {@link module:pages/showcase}
 */
import { DecadeChart } from '@people/components/decade-chart'
import { CreditFilterBar } from '@people/components/credit-filter-bar'
import { PositionList } from '@people/components/position-list'
import type { ShowcaseEntry } from '@components/showcase'
import { peopleCastShowcaseEntries } from './entries-cast'
import { peopleCreditShowcaseEntries } from './entries-credits'
import { peopleProfileShowcaseEntries } from './entries-profile'
import {
  EMPTY_DECADES,
  json,
  LINKED_POSITIONS,
  LONG_POSITIONS,
  MANY_POSITIONS,
  NORMAL_DECADES,
  ONE_POSITION,
  SINGLE_DECADE,
  SKEWED_DECADES,
} from './fixtures'
import { decadeBarsSchema, positionsSchema } from './schemas'

/** Every people component, in index order. */
export const peopleShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'decade-chart',
    title: 'DecadeChart',
    owner: 'people',
    summary:
      'Works per decade: labelled columns, counts, dashed gridlines, peak accent, hover/focus detail.',
    component: DecadeChart,
    fixture: { bars: NORMAL_DECADES, unit: 'anime' },
    controls: [
      { name: 'unit', label: 'Unit', kind: 'text' },
      {
        name: 'bars',
        label: 'Bars (JSON)',
        kind: 'json',
        placeholder: json(NORMAL_DECADES),
        schema: decadeBarsSchema,
      },
    ],
    presets: [
      { label: 'normal', values: { bars: json(NORMAL_DECADES) } },
      { label: 'extreme skew', values: { bars: json(SKEWED_DECADES) } },
      { label: 'single decade', values: { bars: json(SINGLE_DECADE) } },
      { label: 'empty', values: { bars: json(EMPTY_DECADES) } },
    ],
    stageClass: 'max-w-2xl',
  },
  {
    slug: 'position-list',
    title: 'PositionList',
    owner: 'people',
    summary:
      'Positions held, ranked: glyph, full label, bar on a dashed track, count and share.',
    component: PositionList,
    fixture: { positions: MANY_POSITIONS },
    controls: [
      {
        name: 'positions',
        label: 'Positions (JSON)',
        kind: 'json',
        placeholder: json(MANY_POSITIONS),
        schema: positionsSchema,
      },
    ],
    presets: [
      { label: 'many rows', values: { positions: json(MANY_POSITIONS) } },
      { label: 'linked rows', values: { positions: json(LINKED_POSITIONS) } },
      { label: 'one row', values: { positions: json(ONE_POSITION) } },
      { label: 'long labels', values: { positions: json(LONG_POSITIONS) } },
    ],
    stageClass: 'max-w-xl',
  },
  {
    slug: 'credit-filter-bar',
    title: 'CreditFilterBar',
    owner: 'people',
    summary:
      'Header of a Credits / Roles tab narrowed to a decade or position: chip, count, Clear.',
    component: CreditFilterBar,
    fixture: {
      label: '2010s',
      noun: 'anime',
      total: 211,
      clearHref: '#',
    },
    controls: [
      { name: 'label', label: 'Filter (decade or position)', kind: 'text' },
      { name: 'noun', label: 'Noun', kind: 'text' },
      { name: 'total', label: 'Total', kind: 'number' },
    ],
    presets: [
      { label: 'decade', values: { label: '1990s' } },
      {
        label: 'position',
        values: {
          label: 'Theme Song Performance',
          noun: 'works',
          total: '9',
        },
      },
      { label: 'empty', values: { total: '0' } },
    ],
    stageClass: 'max-w-3xl',
  },
  ...peopleProfileShowcaseEntries,
  ...peopleCreditShowcaseEntries,
  ...peopleCastShowcaseEntries,
]
