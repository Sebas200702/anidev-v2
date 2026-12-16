/**
 * Showcase entries for the long-form content components.
 *
 * @module shared/components/showcase/entries-content
 */
import { ContactCard } from '@components/contact-card'
import {
  ContactArt,
  ExpectArt,
  FaqArt,
  HelpArt,
  PrivacyArt,
  TermsArt,
} from '@components/illustrations'
import {
  CategoryNav,
  Checklist,
  ContentHero,
  HelpCard,
  RelatedPages,
  SectionTitle,
  SummaryGrid,
} from '@components/content-blocks'
import { ContentPage } from '@components/content-page'
import { FaqList } from '@components/faq-list'
import { Prose } from '@components/prose'
import type { ContentSection } from '@components/prose/types'
import {
  IconBug,
  IconMail,
  IconDatabase,
  IconPlayerPlay,
  IconShieldCheck,
  IconSparkles,
} from '@tabler/icons-react'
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
      { name: 'eyebrow', label: 'Eyebrow', kind: 'text' },
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'lede', label: 'Lede', kind: 'text' },
      { name: 'kanji', label: 'Japanese backdrop', kind: 'text' },
      { name: 'updated', label: 'Last updated', kind: 'text' },
      { name: 'footnote', label: 'Footnote', kind: 'text' },
      {
        name: 'layout',
        label: 'Layout',
        kind: 'select',
        options: ['reading', 'wide'],
      },
      { name: 'numbered', label: 'Numbered sections', kind: 'boolean' },
      { name: 'sections', label: 'Sections', kind: 'json' },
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
      icon: IconMail,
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
  {
    slug: 'content-hero',
    title: 'ContentHero',
    owner: 'shared',
    summary:
      'Opening of a long-form page: kicker, display title, lede, meta chips.',
    component: ContentHero,
    fixture: {
      eyebrow: 'Legal',
      title: 'Privacy policy',
      lede: 'What we store, why, and how you stay in control.',
      kanji: '私的',
      meta: ['Last updated: December 16, 2026', '5 min read'],
    },
    controls: [
      { name: 'eyebrow', label: 'Eyebrow', kind: 'text' },
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'lede', label: 'Lede', kind: 'text' },
      { name: 'kanji', label: 'Japanese backdrop', kind: 'text' },
      { name: 'meta', label: 'Meta chips', kind: 'json' },
    ],
    presets: [{ label: 'no meta', values: { meta: '[]' } }],
  },
  {
    slug: 'summary-grid',
    title: 'SummaryGrid',
    owner: 'shared',
    summary:
      'At-a-glance points: icon badge, title and one-liner in a bordered grid.',
    component: SummaryGrid,
    fixture: {
      items: [
        {
          icon: IconShieldCheck,
          title: 'Never sold',
          text: 'We do not sell your data.',
        },
        {
          icon: IconSparkles,
          title: 'No ads',
          text: 'AniDev shows no **ads**.',
        },
      ],
    },
    controls: [],
    presets: [],
  },
  {
    slug: 'category-nav',
    title: 'CategoryNav',
    owner: 'shared',
    summary:
      'Anchor cards to the sections of a page, each with an icon and a count.',
    component: CategoryNav,
    fixture: {
      label: 'Question topics',
      noun: 'question',
      items: [
        { id: 'playback', title: 'Playback', count: 3, icon: IconPlayerPlay },
        { id: 'help', title: 'Getting help', count: 1, icon: IconBug },
      ],
    },
    controls: [
      { name: 'label', label: 'Landmark label', kind: 'text' },
      { name: 'noun', label: 'Counted noun', kind: 'text' },
    ],
    presets: [],
  },
  {
    slug: 'help-card',
    title: 'HelpCard',
    owner: 'shared',
    summary: 'Closing "still stuck?" card with a primary and a secondary link.',
    component: HelpCard,
    fixture: {
      title: 'Still stuck?',
      text: 'Write to us or open an issue.',
      kanji: '助',
      primary: { label: 'Contact us', href: '/contact' },
      secondary: {
        label: 'GitHub issues',
        href: 'https://github.com/Sebas200702/anidev-v2/issues',
        external: true,
      },
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'text', label: 'Text', kind: 'text' },
      { name: 'kanji', label: 'Japanese backdrop', kind: 'text' },
      { name: 'primary', label: 'Primary link', kind: 'json' },
      { name: 'secondary', label: 'Secondary link', kind: 'json' },
    ],
    presets: [],
  },
  {
    slug: 'checklist',
    title: 'Checklist',
    owner: 'shared',
    summary: 'Short actionable items, each with a check mark.',
    component: Checklist,
    fixture: {
      items: [
        'Say which page you were on.',
        'Include a [screenshot](/contact).',
      ],
    },
    controls: [{ name: 'items', label: 'Items', kind: 'json' }],
    presets: [],
  },
  {
    slug: 'faq-art',
    title: 'FaqArt',
    owner: 'shared',
    summary: 'Hero illustration: question and answer bubbles with sparks.',
    component: FaqArt,
    fixture: { class: 'w-full max-w-md' },
    controls: [{ name: 'class', label: 'Classes', kind: 'text' }],
    presets: [{ label: 'small', values: { class: 'w-40' } }],
  },
  {
    slug: 'contact-art',
    title: 'ContactArt',
    owner: 'shared',
    summary: 'Hero illustration: envelope with signal arcs.',
    component: ContactArt,
    fixture: { class: 'w-full max-w-md' },
    controls: [{ name: 'class', label: 'Classes', kind: 'text' }],
    presets: [{ label: 'small', values: { class: 'w-40' } }],
  },
  {
    slug: 'privacy-art',
    title: 'PrivacyArt',
    owner: 'shared',
    summary: 'Hero illustration: shield and lock between two data cards.',
    component: PrivacyArt,
    fixture: { class: 'w-full max-w-md' },
    controls: [{ name: 'class', label: 'Classes', kind: 'text' }],
    presets: [{ label: 'small', values: { class: 'w-40' } }],
  },
  {
    slug: 'terms-art',
    title: 'TermsArt',
    owner: 'shared',
    summary: 'Hero illustration: document with checkmarks and a seal.',
    component: TermsArt,
    fixture: { class: 'w-full max-w-md' },
    controls: [{ name: 'class', label: 'Classes', kind: 'text' }],
    presets: [{ label: 'small', values: { class: 'w-40' } }],
  },
  {
    slug: 'help-art',
    title: 'HelpArt',
    owner: 'shared',
    summary: 'Small illustration: lifebuoy, for the help card.',
    component: HelpArt,
    fixture: { class: 'w-full max-w-md' },
    controls: [{ name: 'class', label: 'Classes', kind: 'text' }],
    presets: [{ label: 'small', values: { class: 'w-40' } }],
  },
  {
    slug: 'expect-art',
    title: 'ExpectArt',
    owner: 'shared',
    summary: 'Small illustration: clock and envelope.',
    component: ExpectArt,
    fixture: { class: 'w-full max-w-md' },
    controls: [{ name: 'class', label: 'Classes', kind: 'text' }],
    presets: [{ label: 'small', values: { class: 'w-40' } }],
  },
  {
    slug: 'section-title',
    title: 'SectionTitle',
    owner: 'shared',
    summary:
      'Content section heading: icon tile, mono title, faint kanji and number.',
    component: SectionTitle,
    fixture: {
      headingId: 'demo-heading',
      title: 'What we store',
      kanji: '保管',
      icon: IconDatabase,
      number: '02',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'kanji', label: 'Japanese backdrop', kind: 'text' },
      { name: 'number', label: 'Number', kind: 'text' },
    ],
    presets: [{ label: 'no number', values: { number: '' } }],
  },
  {
    slug: 'related-pages',
    title: 'RelatedPages',
    owner: 'shared',
    summary: 'Closing strip of links to the other information pages.',
    component: RelatedPages,
    fixture: { current: '/faq' },
    controls: [{ name: 'current', label: 'Current path', kind: 'text' }],
    presets: [{ label: 'privacy', values: { current: '/privacy' } }],
  },
]
