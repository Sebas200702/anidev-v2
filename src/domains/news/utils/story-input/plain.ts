/**
 * One line of plain text from outside: no tags, controls or hidden characters.
 *
 * @module domains/news/utils/story-input/plain
 */
export const plainLine = (text: string, max = 200): string =>
  text
    .slice(0, max * 4)
    .replace(/<[^<>]*>|[<>]|\p{Cf}/gu, '')
    .replace(/[\p{Cc}\s]+/gu, ' ')
    .trim()
    .slice(0, max)
