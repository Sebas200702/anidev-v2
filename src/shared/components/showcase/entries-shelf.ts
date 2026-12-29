/**
 * Showcase entry for the shelf rail.
 *
 * @module shared/components/showcase/entries-shelf
 */
import ShelfRailDemo from '@components/shelf-rail/showcase-demo.astro'
import { SHELF_RAIL_COLUMNS } from '@components/shelf-rail/constants'
import ContinueBarDemo from '@components/continue-bar/showcase-demo.astro'
import LinkMenu from '@components/link-menu/link-menu.astro'
import OrderPath from '@components/order-path/order-path.astro'
import type { ShowcaseEntry } from './types'

/** The titled horizontal rail of cards behind every home shelf. */
export const shelfShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'shelf-rail',
    title: 'ShelfRail',
    owner: 'shared',
    summary:
      'Titled horizontal rail with prev/next controls; a whole number of ' +
      'cards fills each page. Filled here with sample placeholder tiles.',
    component: ShelfRailDemo,
    fixture: {
      headingId: 'showcase-shelf-heading',
      title: 'Popular Romance anime',
      kanji: '恋愛',
      detail: '2013–2019',
      viewAllHref: '/search/anime/genre-romance',
      shape: 'poster',
      count: 12,
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'kanji', label: 'Kanji', kind: 'text' },
      { name: 'detail', label: 'Era chip', kind: 'text' },
      { name: 'viewAllHref', label: 'View all link', kind: 'text' },
      {
        name: 'shape',
        label: 'Card shape',
        kind: 'select',
        options: Object.keys(SHELF_RAIL_COLUMNS),
      },
      {
        name: 'count',
        label: 'Sample cards',
        kind: 'number',
        placeholder: '12',
      },
    ],
    presets: [
      { label: 'poster shelf', values: { shape: 'poster' } },
      {
        label: 'square shelf',
        values: { shape: 'square', title: 'Popular openings', kanji: '音楽' },
      },
      { label: 'bare heading', values: { kanji: '', detail: '' } },
      { label: 'short rail', values: { count: '3' } },
    ],
    stageClass: 'w-full',
  },
  {
    slug: 'order-path',
    title: 'OrderPath',
    owner: 'shared',
    summary:
      'Numbered poster path of a franchise; the current title is tagged and ' +
      'brought into view.',
    component: OrderPath,
    fixture: {
      headingId: 'showcase-order-heading',
      title: 'Reading order',
      kanji: '読む順',
      orderName: 'publication order',
      nowLabel: 'Now viewing',
      entries: ['Phantom Blood', 'Battle Tendency', 'Stardust Crusaders'].map(
        (title, index) => ({
          position: index + 1,
          href: '#',
          title,
          imageUrl: '/placeholder.webp',
          meta: 'Manga · 1987',
          isCurrent: index === 1,
        })
      ),
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'nowLabel', label: 'Current tag', kind: 'text' },
      { name: 'orderName', label: 'Order name', kind: 'text' },
      { name: 'note', label: 'Note', kind: 'text' },
      {
        name: 'shape',
        label: 'Cover shape',
        kind: 'select',
        options: ['poster', 'disc'],
      },
      {
        name: 'notePlacement',
        label: 'Note placement',
        kind: 'select',
        options: ['tools', 'title'],
      },
      {
        name: 'appearance',
        label: 'Appearance',
        kind: 'select',
        options: ['', 'player'],
      },
      { name: 'entries', label: 'Entries (JSON)', kind: 'json' },
    ],
    presets: [
      {
        label: 'song themes',
        values: { title: 'Openings and endings', shape: 'disc' },
      },
    ],
  },
  {
    slug: 'continue-bar',
    title: 'ContinueBar',
    owner: 'shared',
    summary: 'Progress line inside a primary button that continues something.',
    component: ContinueBarDemo,
    fixture: { share: 0.6, label: 'Continue ch. 381' },
    controls: [
      { name: 'share', label: 'Share::part', kind: 'number' },
      { name: 'label', label: 'Label', kind: 'text' },
    ],
  },
  {
    slug: 'link-menu',
    title: 'LinkMenu',
    owner: 'shared',
    summary: 'Dropdown of real links, one current: sort orders, languages.',
    component: LinkMenu,
    fixture: {
      label: 'Sort',
      items: [
        { label: 'Newest first', href: '?', isCurrent: true },
        { label: 'Oldest first', href: '?order=oldest', isCurrent: false },
      ],
    },
    controls: [
      { name: 'label', label: 'Label', kind: 'text' },
      { name: 'items', label: 'Items (JSON)', kind: 'json' },
    ],
    stageClass: 'max-w-md min-h-40',
  },
]
