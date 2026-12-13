/**
 * Showcase entries for the people domain's chart components.
 *
 * @module domains/people/showcase/entries
 * @remarks Fixture-only: both components receive plain data from the page.
 *
 * @see {@link module:pages/showcase}
 */
import { DecadeChart } from '@people/components/decade-chart'
import { CreditDrilldown } from '@people/components/credit-drilldown'
import { PositionList } from '@people/components/position-list'
import type { ShowcaseEntry } from '@components/showcase'
import {
  DRILL_CREDITS,
  EMPTY_DECADES,
  json,
  LONG_POSITIONS,
  MANY_POSITIONS,
  NORMAL_DECADES,
  ONE_POSITION,
  SINGLE_DECADE,
  SKEWED_DECADES,
} from './fixtures'
import { creditsSchema, decadeBarsSchema, positionsSchema } from './schemas'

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
      { name: 'selected', label: 'Selected decade (2010s)', kind: 'text' },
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
      { label: 'selected decade', values: { selected: '2000s' } },
      {
        label: 'empty decade selected',
        values: { bars: json(SKEWED_DECADES), selected: '1980s' },
      },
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
      { name: 'selected', label: 'Selected position', kind: 'text' },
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
      { label: 'selected row', values: { selected: 'Voice Actor' } },
      { label: 'one row', values: { positions: json(ONE_POSITION) } },
      { label: 'long labels', values: { positions: json(LONG_POSITIONS) } },
    ],
    stageClass: 'max-w-xl',
  },
  {
    slug: 'credit-drilldown',
    title: 'CreditDrilldown',
    owner: 'people',
    summary:
      'Works behind a picked decade or position: header, Clear, rows, Show more.',
    component: CreditDrilldown,
    fixture: {
      title: '1990s',
      noun: 'anime',
      total: 60,
      credits: DRILL_CREDITS,
      clearHref: '#',
      moreHref: '#',
      moreCount: 24,
    },
    controls: [
      { name: 'title', label: 'Title (decade or position)', kind: 'text' },
      { name: 'noun', label: 'Noun', kind: 'text' },
      { name: 'total', label: 'Total', kind: 'number' },
      {
        name: 'credits',
        label: 'Credits (JSON)',
        kind: 'json',
        placeholder: json(DRILL_CREDITS),
        schema: creditsSchema,
      },
    ],
    presets: [
      { label: 'decade', values: { title: '1990s' } },
      {
        label: 'position',
        values: { title: 'Theme Song Performance', noun: 'works', total: '9' },
      },
      { label: 'empty', values: { total: '0', credits: '[]' } },
    ],
    stageClass: 'max-w-3xl',
  },
]
