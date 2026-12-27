/**
 * Data as short lines, which cost fewer tokens than JSON. The mark that ends
 * the block is random, so no text can hold it.
 *
 * @module domains/ai/tools/line-block/util
 */
import { randomBytes } from 'node:crypto'

/** One line each: a break inside a text would start a line of its own. */
export const lineBlock = (
  source: string,
  lines: readonly string[],
  id = randomBytes(4).toString('hex')
): string => {
  const safe = lines.map((line) =>
    line.replace(/\s+/g, ' ').replaceAll('<', '‹').replaceAll('>', '›')
  )
  return `<data id="${id}" source="${source}">\n${safe.join('\n')}\n</data id="${id}">`
}
