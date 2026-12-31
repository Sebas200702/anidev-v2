/**
 * How a page or an article tells of one episode among others. Pure.
 *
 * @module domains/news/utils/source-claims/episode-words
 */
export const KIND = String.raw`(?:episodes?|specials?|ovas?)\b`
/** `The "Karen Ogre" special episode`, `an episode titled "Karen Ogre"`. */
const TITLED = new RegExp(
  [
    String.raw`["“]([^"“”]+)["”] (?:(?:special|new|extra|bonus) )*${KIND}`,
    String.raw`\b${KIND}(?: (?:titled|called|named))? ["“]([^"“”]+)["”]`,
  ].join('|'),
  'giu'
)
/** An episode told of without its title: `the new episode`. */
export const UNNAMED = new RegExp(
  String.raw`\b(?:the|this) (?:[\p{L}-]+ ){0,2}${KIND}`,
  'iu'
)
export const NUMBERED = /\b\d+(?:st|nd|rd|th) episodes?\b|\bepisodes? \d+\b/gi

/** @returns The titles of episodes a paragraph quotes */
export const episodeTitles = (text: string): string[] =>
  [...text.matchAll(TITLED)].map(([, before, after]) =>
    (before ?? after).replace(/[.,!?]$/, '')
  )
