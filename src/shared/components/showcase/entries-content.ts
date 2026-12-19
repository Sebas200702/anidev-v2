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
import { booleanControl, jsonControl, textControl } from './controls'
import type { ShowcaseControl, ShowcaseEntry } from './types'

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
/** Eyebrow, title, lede and kanji: the text props the hero-style components share. */
const HERO_TEXT_CONTROLS: readonly ShowcaseControl[] = [
  textControl('eyebrow', 'Eyebrow'),
  textControl('title', 'Title'),
  textControl('lede', 'Lede'),
  textControl('kanji', 'Japanese backdrop'),
]

/** A decorative illustration entry: one `class` prop and a small preset. */
const artEntry = (
  slug: string,
  title: string,
  summary: string,
  component: ShowcaseEntry['component']
): ShowcaseEntry => ({
  slug,
  title,
  owner: 'shared',
  summary,
  component,
  fixture: { class: 'w-full max-w-md' },
  controls: [textControl('class', 'Classes')],
  presets: [{ label: 'small', values: { class: 'w-40' } }],
})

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
    controls: [...HERO_TEXT_CONTROLS, jsonControl('meta', 'Meta chips')],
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
      textControl('label', 'Landmark label'),
      textControl('noun', 'Counted noun'),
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
      textControl('title', 'Title'),
      textControl('text', 'Text'),
      textControl('kanji', 'Japanese backdrop'),
      jsonControl('primary', 'Primary link'),
      jsonControl('secondary', 'Secondary link'),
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
    controls: [jsonControl('items', 'Items')],
    presets: [],
  },
  artEntry(
    'faq-art',
    'FaqArt',
    'Hero illustration: question and answer bubbles with sparks.',
    FaqArt
  ),
  artEntry(
    'contact-art',
    'ContactArt',
    'Hero illustration: envelope with signal arcs.',
    ContactArt
  ),
  artEntry(
    'privacy-art',
    'PrivacyArt',
    'Hero illustration: shield and lock between two data cards.',
    PrivacyArt
  ),
  artEntry(
    'terms-art',
    'TermsArt',
    'Hero illustration: document with checkmarks and a seal.',
    TermsArt
  ),
  artEntry(
    'help-art',
    'HelpArt',
    'Small illustration: lifebuoy, for the help card.',
    HelpArt
  ),
  artEntry(
    'expect-art',
    'ExpectArt',
    'Small illustration: clock and envelope.',
    ExpectArt
  ),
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
      textControl('title', 'Title'),
      textControl('kanji', 'Japanese backdrop'),
      textControl('number', 'Number'),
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
    controls: [textControl('current', 'Current path')],
    presets: [{ label: 'privacy', values: { current: '/privacy' } }],
  },
]
