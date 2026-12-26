/**
 * Showcase entries for the people credit, role and cast components.
 *
 * @module domains/people/showcase/entries-credits
 * @remarks Fixture-only: the page route hands every component plain data.
 */
import type { ShowcaseEntry } from '@components/showcase'
import { AboutText } from '@people/components/about-text'
import { CreditCard } from '@people/components/credit-card'
import { CreditList } from '@people/components/credit-list'
import { CreditRow } from '@people/components/credit-row'
import { PageNav } from '@people/components/page-nav'
import { CREDIT_FIXTURE, LONG_ABOUT } from './fixtures-credits'
import { json } from './fixtures'

/** About text, credit row and pager. */
export const peopleCreditShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'about-text',
    title: 'AboutText',
    owner: 'people',
    summary: 'Biography with a clamp and a Read more toggle past a length.',
    component: AboutText,
    fixture: { id: 'about-demo', text: LONG_ABOUT },
    controls: [{ name: 'text', label: 'Text', kind: 'text' }],
    presets: [
      { label: 'long (clamped)', values: { text: LONG_ABOUT } },
      { label: 'short', values: { text: 'Bounty hunter aboard the Bebop.' } },
    ],
    stageClass: 'max-w-2xl',
  },
  {
    slug: 'credit-row',
    title: 'CreditRow',
    owner: 'people',
    summary: 'One credited work with every position the person held on it.',
    component: CreditRow,
    fixture: { credit: CREDIT_FIXTURE },
    controls: [
      { name: 'credit.title', label: 'Title', kind: 'text' },
      { name: 'credit.year', label: 'Year', kind: 'number' },
      { name: 'credit.score', label: 'Score', kind: 'number' },
      {
        name: 'credit.medium',
        label: 'Medium',
        kind: 'select',
        options: ['anime', 'manga'],
      },
      {
        name: 'credit.positions',
        label: 'Positions (JSON)',
        kind: 'json',
        placeholder: json(CREDIT_FIXTURE.positions),
      },
    ],
    presets: [
      { label: 'manga', values: { 'credit.medium': 'manga' } },
      { label: 'one position', values: { 'credit.positions': '["Director"]' } },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'credit-card',
    title: 'CreditCard',
    owner: 'people',
    summary: 'The grid view of a credit: poster, positions and year.',
    component: CreditCard,
    fixture: { credit: CREDIT_FIXTURE },
    controls: [
      { name: 'credit.title', label: 'Title', kind: 'text' },
      { name: 'credit.year', label: 'Year', kind: 'number' },
      { name: 'credit.score', label: 'Score', kind: 'number' },
    ],
    presets: [{ label: 'manga', values: { 'credit.medium': 'manga' } }],
    stageClass: 'mx-auto w-44',
  },
  {
    slug: 'credit-list',
    title: 'CreditList',
    owner: 'people',
    summary: 'Credits in both layouts of the Grid/List switch.',
    component: CreditList,
    fixture: { credits: [CREDIT_FIXTURE] },
    controls: [
      {
        name: 'credits',
        label: 'Credits (JSON)',
        kind: 'json',
        placeholder: json([CREDIT_FIXTURE]),
      },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'page-nav',
    title: 'PageNav',
    owner: 'people',
    summary:
      'Previous/next links for a paginated tab; hidden on a single page.',
    component: PageNav,
    fixture: {
      path: '/character/422/guts/appearances',
      page: 2,
      total: 120,
      pageSize: 48,
    },
    controls: [
      { name: 'page', label: 'Page', kind: 'number' },
      { name: 'total', label: 'Total items', kind: 'number' },
      { name: 'pageSize', label: 'Page size', kind: 'number' },
    ],
    presets: [
      { label: 'first page', values: { page: '1' } },
      { label: 'last page', values: { page: '3' } },
      { label: 'single page (renders nothing)', values: { total: '10' } },
    ],
    stageClass: 'max-w-3xl',
  },
]
