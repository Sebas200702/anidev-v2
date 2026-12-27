/** A page, and claims about it. Every sentence is invented. */
import type { QuotedClaim } from '@ai/agents'

export const PARAGRAPHS = [
  'Foo Season 2 Casts Emi Oka',
  'The staff announced on December 25 that Emi Oka joins Foo season 2 as Vera.',
  'The Bar perform the ending theme "Night Bus".',
  'Ken Abe is returning as Rolf. Mia Sato directs.',
  'The anime will premiere on April 3, 2027, and its first season aired in 2024.',
  'A stage event will stream on YouTube.',
]
export const pages = [
  {
    number: 1,
    outlet: 'animecorner',
    sourceName: 'Anime Corner',
    date: '2026-12-25',
    paragraphs: PARAGRAPHS,
  },
]
export const claim = (over: Partial<QuotedClaim>): QuotedClaim => ({
  novelty: 'new',
  kind: 'cast',
  value: 'Emi Oka',
  extras: { about: 'Foo season 2', role: 'Vera' },
  source: 1,
  paragraph: 2,
  quote: 'Emi Oka joins Foo season 2 as Vera',
  ...over,
})
export const premiere = (value: string, quote = 'premiere on April 3, 2027') =>
  claim({ kind: 'premiere', value, extras: {}, paragraph: 5, quote })
