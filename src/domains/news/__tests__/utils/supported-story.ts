/** A cast story with a claim, a known voice and a plot. */
import type { Claim } from '@news/utils/story-input'

export const line = (text: string) => ({ id: 'f1', text })
export const story = {
  events: ['cast' as const],
  work: 'Foo',
  subject: 'Foo',
  season: null,
  relation: null,
  eventName: null,
  licensor: null,
  announcedBy: null,
  claims: [
    {
      kind: 'cast',
      text: 'Vera: Emi Oka',
      novelty: 'new',
      outlets: ['A'],
    } as Claim,
  ],
  input: {
    facts: [
      line('The news: Emi Oka joins the cast of Foo as Vera.'),
      line('Known before, not news: the cast includes Jiro Abe as Otto.'),
      line('Plot: Vera returns to Moon Village after her father died.'),
    ],
    catalog: [line('Source work: Bar Tales (manga).')],
  },
}
