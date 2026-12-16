/**
 * Showcase entries for the long-form content components.
 *
 * @module shared/components/showcase/entries-content
 */
import { ContactCard } from '@components/contact-card'
import { ContentPage } from '@components/content-page'
import { FaqList } from '@components/faq-list'
import { Prose } from '@components/prose'
import type { ContentSection } from '@components/prose/types'
import type { ShowcaseEntry } from './types'

const SECTIONS: readonly ContentSection[] = [
  {
    id: 'one',
    title: 'First section',
    kanji: '一',
    blocks: [
      { type: 'p', text: 'Body text with a [link](/about) and `code`.' },
      { type: 'list', items: ['First', 'Second'] },
    ],
  },
  {
    id: 'two',
    title: 'Second section',
    blocks: [{ type: 'note', text: 'A callout for **important** notes.' }],
  },
  {
    id: 'three',
    title: 'Third section',
    blocks: [{ type: 'code', label: 'Request', code: 'curl /api/health' }],
  },
]

const FAQ_ITEMS = [
  { question: 'Do I need an account?', answer: 'No. Browsing is open.' },
  { question: 'Is it free?', answer: 'Yes, and it shows **no ads**.' },
]

/** Content page layout, its block renderer, the FAQ accordion and the card. */
export const contentShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'content-page',
    title: 'ContentPage',
    owner: 'shared',
    summary:
      'Long-form layout: kicker, h1, lede, 65ch prose column and a sticky table of contents from xl.',
    component: ContentPage,
    fixture: {
      eyebrow: 'Legal',
      title: 'Privacy policy',
      lede: 'What we store, why, and how you stay in control.',
      kanji: '私的',
      updated: 'December 16, 2026',
      sections: SECTIONS,
      footnote: 'Provided for transparency. Not legal advice.',
    },
    controls: [
      { name: 'eyebrow', label: 'Eyebrow', kind: 'text' },
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'lede', label: 'Lede', kind: 'text' },
      { name: 'kanji', label: 'Japanese backdrop', kind: 'text' },
      { name: 'updated', label: 'Last updated', kind: 'text' },
      { name: 'footnote', label: 'Footnote', kind: 'text' },
      { name: 'sections', label: 'Sections', kind: 'json' },
    ],
    presets: [
      { label: 'legal', values: { eyebrow: 'Legal' } },
      { label: 'no date', values: { updated: '' } },
      { label: 'no kanji', values: { kanji: '' } },
    ],
  },
  {
    slug: 'prose',
    title: 'Prose',
    owner: 'shared',
    summary:
      'Renders content blocks: paragraphs, lists, code, tables, callouts, FAQ and cards.',
    component: Prose,
    fixture: { blocks: SECTIONS.flatMap((section) => section.blocks) },
    controls: [{ name: 'blocks', label: 'Blocks', kind: 'json' }],
    presets: [
      {
        label: 'table',
        values: {
          blocks: JSON.stringify([
            {
              type: 'table',
              caption: 'Limits',
              head: ['Scope', 'Limit'],
              rows: [['General API', '60 requests']],
            },
          ]),
        },
      },
    ],
  },
  {
    slug: 'faq-list',
    title: 'FaqList',
    owner: 'shared',
    summary: 'Questions as a native details/summary accordion, zero JS.',
    component: FaqList,
    fixture: { items: FAQ_ITEMS },
    controls: [{ name: 'items', label: 'Items', kind: 'json' }],
    presets: [
      {
        label: 'single',
        values: { items: JSON.stringify([FAQ_ITEMS[0]]) },
      },
    ],
  },
  {
    slug: 'contact-card',
    title: 'ContactCard',
    owner: 'shared',
    summary: 'One contact channel as a link card with a hard hover shadow.',
    component: ContactCard,
    fixture: {
      title: 'Email',
      description: 'General questions and anything private.',
      label: 'contact@anidev.app',
      href: 'mailto:contact@anidev.app',
      external: false,
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'description', label: 'Description', kind: 'text' },
      { name: 'label', label: 'Label', kind: 'text' },
      { name: 'href', label: 'Link', kind: 'text' },
      { name: 'external', label: 'External', kind: 'boolean' },
    ],
    presets: [
      {
        label: 'github',
        values: {
          title: 'Report a bug',
          label: 'GitHub issues',
          href: 'https://github.com/Sebas200702/anidev-v2/issues',
          external: 'true',
        },
      },
    ],
  },
]
