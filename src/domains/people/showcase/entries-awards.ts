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

const AWARDS = MANY.map((name, index) => ({
  name,
  wins: index === 0 ? [1999, 2001, 2003, 2009].map((year) => ({ year })) : [],
}))

export const awardCardsEntry: ShowcaseEntry = {
  slug: 'award-cards',
  title: 'AwardCards',
  owner: 'people',
  summary: 'Awards of a person or artist: one card per awarding body.',
  component: AwardCards,
  fixture: { awards: AWARDS },
  controls: [{ name: 'awards', label: 'Awards', kind: 'json' }],
  presets: [1, 2, 4, AWARDS.length].map((count) => ({
    label: `${count} award${count === 1 ? '' : 's'}`,
    values: { awards: JSON.stringify(AWARDS.slice(0, count)) },
  })),
}
