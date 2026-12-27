/**
 * Showcase entry of the notable works.
 *
 * @module domains/people/showcase/entries-works
 */
import type { ShowcaseEntry } from '@components/showcase'
import { NotableWorks } from '@people/components/notable-works'
import { personProfileFixture } from './fixtures-profile'

const { notableWorks } = personProfileFixture

export const notableWorksEntry: ShowcaseEntry = {
  slug: 'notable-works',
  title: 'NotableWorks',
  owner: 'people',
  summary: 'Poster cards of the works we hold, chips for the rest.',
  component: NotableWorks,
  fixture: { works: notableWorks, total: 2 },
  controls: [{ name: 'works', label: 'Works', kind: 'json' }],
  presets: [
    {
      label: 'chips only',
      values: {
        works: JSON.stringify({ cards: [], others: notableWorks.others }),
      },
    },
  ],
}
