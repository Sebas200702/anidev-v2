/**
 * Showcase entries for the content page, prose, FAQ and contact card.
 *
 * @module shared/components/showcase/entries-content-pages
 */
import { ContactCard } from '@components/contact-card'
import { ContentPage } from '@components/content-page'
import { FaqList } from '@components/faq-list'
import { Prose } from '@components/prose'
import { IconMail } from '@tabler/icons-react'
import { booleanControl, jsonControl, textControl } from './controls'
import type { ShowcaseEntry } from './types'
import {
  FAQ_ITEMS,
  HERO_TEXT_CONTROLS,
  SECTIONS,
} from './entries-content-fixtures'

export const contentPageShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'content-page',
    title: 'ContentPage',
    owner: 'shared',
    summary:
      'Long-form layout: hero with meta chips, 70ch prose column, sticky numbered table of contents from xl; `wide` layout drops the rail.',
    component: ContentPage,
    fixture: {
      eyebrow: 'Legal',
      title: 'Privacy policy',
      lede: 'What we store, why, and how you stay in control.',
      kanji: '私的',
      updated: 'December 16, 2026',
      sections: SECTIONS,
      footnote: 'Provided for transparency. Not legal advice.',
      layout: 'reading',
      numbered: true,
    },
    controls: [
      ...HERO_TEXT_CONTROLS,
      textControl('updated', 'Last updated'),
      textControl('footnote', 'Footnote'),
      {
        name: 'layout',
        label: 'Layout',
        kind: 'select',
        options: ['reading', 'wide'],
      },
      booleanControl('numbered', 'Numbered sections'),
      jsonControl('sections', 'Sections'),
    ],
    presets: [
      { label: 'legal', values: { eyebrow: 'Legal' } },
      { label: 'no date', values: { updated: '' } },
      { label: 'no kanji', values: { kanji: '' } },
      { label: 'wide', values: { layout: 'wide' } },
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
    controls: [jsonControl('blocks', 'Blocks')],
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
    controls: [jsonControl('items', 'Items')],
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
      icon: IconMail,
    },
    controls: [
      textControl('title', 'Title'),
      textControl('description', 'Description'),
      textControl('label', 'Label'),
      textControl('href', 'Link'),
      booleanControl('external', 'External'),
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
