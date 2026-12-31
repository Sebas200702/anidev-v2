/**
 * An article that talks of what its writer was given, not of the news. Pure.
 *
 * @module domains/news/services/composer/own-material
 */
export const OWN_MATERIAL =
  'talks of our sources or catalog: tell the fact without those words'

const MATERIAL = new RegExp(
  [
    String.raw`\b(?:(?:background|our) catalog(?:ue)?\b|`,
    'catalog(?:ue)? (?:information|lines?|data)|',
    'background (?:information|lines?)|source (?:pages?|',
    'material provided)|as (?:noted|listed|',
    String.raw`stated) in (?:the )?(?:background|pages?|sources?)\b)`,
  ].join(''),
  'i'
)

export const tellsOwnMaterial = (sentence: string): boolean =>
  MATERIAL.test(sentence)
