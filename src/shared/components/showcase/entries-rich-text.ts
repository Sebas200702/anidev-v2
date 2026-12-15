/**
 * Showcase entry for the shared rich text renderer.
 *
 * @module shared/components/showcase/entries-rich-text
 */
import { RichText } from '@components/rich-text'
import { z } from 'zod'
import type { ShowcaseEntry } from './types'

const SAMPLE = [
  '**Height:** 167 cm',
  'A cheerful *student* who meets [Nendou](https://anilist.co/character/90108) and reads [an external page](https://example.com/page).',
  'Not markup: <script>alert(1)</script> <img src=x onerror=alert(1)> [click](javascript:alert(1)) **unclosed',
].join('\n\n')

const LINKS = '{"anilist:character:90108":"/character/7/yuu-nendou"}'

/** The description renderer: safe markdown subset with resolved links. */
export const richTextShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'rich-text',
    title: 'RichText',
    owner: 'shared',
    summary:
      'Description markdown: bold, italic, links (resolved internal vs external) and HTML or javascript: attempts shown as plain text.',
    component: RichText,
    fixture: { text: SAMPLE, links: JSON.parse(LINKS) },
    controls: [
      { name: 'text', label: 'Text', kind: 'text' },
      {
        name: 'links',
        label: 'Resolved links (JSON)',
        kind: 'json',
        placeholder: LINKS,
        schema: z.record(z.string(), z.string()),
      },
    ],
    presets: [
      { label: 'mixed', values: { text: SAMPLE, links: LINKS } },
      {
        label: 'unresolved (all external)',
        values: { text: SAMPLE, links: '{}' },
      },
      {
        label: 'xss attempts',
        values: {
          text: '<script>alert(1)</script>\n\n[x](javascript:alert(1)) [y](data:text/html;base64,AAAA) <a href="javascript:alert(1)">z</a>',
          links: '{}',
        },
      },
    ],
    stageClass: 'max-w-[72ch]',
  },
]
