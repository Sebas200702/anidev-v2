/**
 * Showcase entry for the shared picture credit.
 *
 * @module shared/components/showcase/entries-picture-credit
 */
import { PictureCredit } from '@components/picture-credit'
import type { ShowcaseEntry } from './types'

const licensed = {
  source: 'commons',
  author: 'Jane Doe',
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  fileUrl: 'https://commons.wikimedia.org/wiki/File:Example.jpg',
} as const

/** The source and licence under a hero picture. */
export const pictureCreditShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'picture-credit',
    title: 'PictureCredit',
    owner: 'shared',
    summary:
      'Author, licence and file page of a Wikimedia Commons photo, or the X profile a portrait comes from.',
    component: PictureCredit,
    fixture: { credit: licensed },
    controls: [{ name: 'credit', label: 'Credit', kind: 'json' }],
    presets: [
      { label: 'CC BY-SA', values: { credit: JSON.stringify(licensed) } },
      {
        label: 'public domain',
        values: {
          credit: JSON.stringify({
            ...licensed,
            author: null,
            license: null,
            licenseUrl: null,
          }),
        },
      },
      {
        label: 'X',
        values: {
          credit: JSON.stringify({ source: 'x', href: 'https://x.com/a' }),
        },
      },
    ],
  },
]
