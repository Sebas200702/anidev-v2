/**
 * The words that open a synopsis, and those that point at somebody real.
 *
 * @module domains/news/utils/support/frame
 */
/** Somebody by a trade or a number, whom no name tells. */
export const POINTED = new RegExp(
  [
    String.raw`\b(?:the|this|its) (?:[\w-]+ )?(?:director|author|creator|`,
    String.raw`writer|mangaka|composer|singer|artist|actor|actress|producer|`,
    String.raw`designer|veteran|duo|pair)\b|^(?:both|they)\b`,
  ].join(''),
  'i'
)

/** `The series follows`: what a synopsis opens with is no news of the work. */
export const FRAME = new RegExp(
  [
    String.raw`^\W*(?:(?:set in|in) [^,]+, )?(?:the |this |its |`,
    String.raw`new )*(?:[\w-]+ )?(?:story|plot|series|anime|manga|show|film|`,
    String.raw`movie|tale|premise) (?:follows|tells|centers|centres|revolves|`,
    String.raw`depicts|is about|is set|begins|opens|unfolds|focuses)\b`,
  ].join(''),
  'i'
)
