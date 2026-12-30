/** Board units one letter of the longest word may use, times its letters. */
const ROOM = 870
/** Characters the year adds to the line on a phone: a space and four digits. */
const YEAR = 5

/**
 * The size of the season name, so the posters beside it never cover it.
 *
 * @param name - Season as written in the page language, one word or more
 * @returns `board` in board units; `line`, the characters a phone fits in one
 */
export const heroTitleSize = (name: string) => {
  const words = name.split(' ')
  const longest = Math.max(...words.map((word) => word.length))
  return {
    board: Math.min(words.length > 1 ? 120 : 190, Math.floor(ROOM / longest)),
    line: name.length + YEAR,
  }
}
