/**
 * Fixtures shared by the content showcase entries.
 *
 * @module shared/components/showcase/entries-content-fixtures
 */
import type { ContentSection } from '@components/prose/types'
import { textControl } from './controls'
import type { ShowcaseControl, ShowcaseEntry } from './types'

export const SECTIONS: readonly ContentSection[] = [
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

export const FAQ_ITEMS = [
  { question: 'Do I need an account?', answer: 'No. Browsing is open.' },
  { question: 'Is it free?', answer: 'Yes, and it shows **no ads**.' },
]

/** Content page layout, its block renderer, the FAQ accordion and the card. */
/** Eyebrow, title, lede and kanji: the text props the hero-style components share. */
export const HERO_TEXT_CONTROLS: readonly ShowcaseControl[] = [
  textControl('eyebrow', 'Eyebrow'),
  textControl('title', 'Title'),
  textControl('lede', 'Lede'),
  textControl('kanji', 'Japanese backdrop'),
]

/** A decorative illustration entry: one `class` prop and a small preset. */
export const artEntry = (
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
