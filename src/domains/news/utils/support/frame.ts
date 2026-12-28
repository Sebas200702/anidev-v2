/**
 * The words that open a synopsis, and those that point at somebody real.
 *
 * @module domains/news/utils/support/frame
 */
/** Somebody by a trade or a number, whom no name tells. */
export const POINTED =
  /\b(?:the|this|its) (?:[\w-]+ )?(?:director|author|creator|writer|mangaka|composer|singer|artist|actor|actress|producer|designer|veteran|duo|pair)\b|^(?:both|they)\b/i

/** `The series follows`: what a synopsis opens with is no news of the work. */
export const FRAME =
  /^\W*(?:(?:set in|in) [^,]+, )?(?:the |this |its |new )*(?:[\w-]+ )?(?:story|plot|series|anime|manga|show|film|movie|tale|premise) (?:follows|tells|centers|centres|revolves|depicts|is about|is set|begins|opens|unfolds|focuses)\b/i
