/**
 * The names of a story that are nobody: its titles, and whatever else code
 * knows for no person.
 *
 * @module domains/news/utils/source-claims/titles
 */
import type { Told } from './supported'
import { without } from './strip'

/** Told in our own words: whoever a premise names is a character. */
export const PREMISE_LINE = /^(?:plot:|premise of )/i
/** Lines whose names are works, companies and places to read or watch. */
const THING_LINE = new RegExp(
  [
    String.raw`^(?:(?:context|also new): )?(?:[^:]* publishes |the (?:magazine|`,
    String.raw`imprint|television channels?) of |(?:magazine|studio|type|`,
    String.raw`volumes|anime adaptation) of |source work:|earlier:|`,
    String.raw`adapted from:)`,
  ].join(''),
  'i'
)

export const titlesOf = ({
  work,
  subject,
  eventName,
  nativeTitle,
  aliases = [],
}: Told): string[] =>
  [work, subject, eventName, nativeTitle, ...aliases].filter(
    (title): title is string => !!title
  )

const textsOf = ({ input }: Told) =>
  [...(input?.facts ?? []), ...(input?.catalog ?? [])].map(({ text }) => text)

export const premiseOf = (story: Told): string =>
  textsOf(story)
    .filter((text) => PREMISE_LINE.test(text))
    .map((text) => without(text, titlesOf(story)))
    .join('\n')

/** `Emi Oka as Vera`: who is played. */
const PLAYED = /\bas ((?:\p{Lu}[\p{L}\p{M}\d'’-]*\s?)+)/gu

/** Texts whose capitalized names are no people. */
export const thingsOf = (story: Told): string[] => [
  ...titlesOf(story),
  ...textsOf(story).filter(
    (text) => PREMISE_LINE.test(text) || THING_LINE.test(text)
  ),
  ...textsOf(story)
    .filter((text) => !PREMISE_LINE.test(text))
    .flatMap((text) => [...text.matchAll(PLAYED)].map(([, name]) => name)),
  ...(story.licensor ? [story.licensor] : []),
  ...story.claims.flatMap((claim) => {
    if (claim.kind === 'studio') return [claim.text, ...claim.outlets]
    if (claim.kind === 'stream') return [claim.service, claim.region]
    if (claim.kind === 'song') return [claim.song.song]
    if (claim.kind === 'date') return [claim.date.subject]
    // `Vera: Emi Oka`: the character, never the actor.
    return claim.kind === 'cast'
      ? [claim.text.split(': ').slice(0, -1).join(' '), ...claim.outlets]
      : claim.outlets
  }),
]
