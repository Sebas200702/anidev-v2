/**
 * Showcase entries for the content blocks.
 *
 * @module shared/components/showcase/entries-content-blocks
 */
import {
  CategoryNav,
  Checklist,
  ContentHero,
  HelpCard,
  SummaryGrid,
} from '@components/content-blocks'
import {
  IconBug,
  IconPlayerPlay,
  IconShieldCheck,
  IconSparkles,
} from '@tabler/icons-react'
import { jsonControl, textControl } from './controls'
import type { ShowcaseEntry } from './types'
import { HERO_TEXT_CONTROLS } from './entries-content-fixtures'

export const contentBlockShowcaseEntries: readonly ShowcaseEntry[] = [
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
]
