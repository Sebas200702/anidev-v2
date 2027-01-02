/**
 * Whether a sentence claims new cast, and whether a page announces any. Pure.
 *
 * @module domains/news/utils/fact-slips/new-cast
 */
const NEW = '(?:(?:brand|all)[- ])?new|fresh|different'

/** `a fresh voice cast`, `new voices`; never a fresh visual. */
export const NEW_CAST = new RegExp(
  String.raw`\bnew voice\b|\b(?:${NEW}) (?:voice )?(?:cast|voices|voice actors)\b`,
  'i'
)
const SAYS_NEW = new RegExp(
  [
    String.raw`\b(?:new(?:ly)?|more|additional|join\w*|add\w*)\b[^.]*\b(?:cast|`,
    String.raw`voices?|members?)\b|\b(?:cast|members?)\b[^.]*\b(?:join\w*|`,
    String.raw`add\w*|new)\b`,
  ].join(''),
  'i'
)
const RETURNING =
  /\b(?:return\w*|repris\w*)\b[^.]*\b(?:cast|voices?|members?)\b/i
/** Beside who returns, `new` may be of the season. */
const ADDS = new RegExp(
  String.raw`\b(?:join|add)\w*\b|\b(?:${NEW}|more|additional) (?:\w+ )?(?:cast|voices?|members?)\b`,
  'i'
)

/** A line at a time: a list has no full stops to end its sentences. */
export const announcesCast = (pages: readonly string[]): boolean =>
  pages
    .flatMap((page) => page.split(/\n|(?<=\.)\s/))
    .some(
      (line) =>
        SAYS_NEW.test(line) && (!RETURNING.test(line) || ADDS.test(line))
    )
