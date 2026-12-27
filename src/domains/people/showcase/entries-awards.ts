/**
 * Showcase entry of the awards cards.
 *
 * @module domains/people/showcase/entries-awards
 */
import type { ShowcaseEntry } from '@components/showcase'
import { AwardCards } from '@people/components/award-cards'

const MANY = [
  'Annie Award for Directing in a Feature Production',
  'Annie Award for Writing in a Feature Production',
  'Golden Lion for Lifetime Achievement',
  'Golden Bear',
  'Medal with Purple Ribbon',
  'Person of Cultural Merit',
  'Star on Hollywood Walk of Fame',
  'Academy Honorary Award',
  'Asahi Prize',
]

export const awardCardsEntry: ShowcaseEntry = {
  slug: 'award-cards',
  title: 'AwardCards',
  owner: 'people',
  summary: 'Awards of a person or artist: one card per awarding body.',
  component: AwardCards,
  fixture: { values: MANY },
  controls: [{ name: 'values', label: 'Values', kind: 'json' }],
  presets: [1, 2, 4, MANY.length].map((count) => ({
    label: `${count} award${count === 1 ? '' : 's'}`,
    values: { values: JSON.stringify(MANY.slice(0, count)) },
  })),
}
