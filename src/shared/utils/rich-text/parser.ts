/**
 * Parser of the rich-text subset used by descriptions.
 *
 * @module shared/utils/rich-text/parser
 * @remarks
 * Supported: paragraphs (blank-line separated), line breaks, `**bold**`,
 * `*italic*`, `_italic_`, `[text](url)` links and `~!spoiler!~` (dropped).
 * Everything else, HTML included, stays literal text; the output is an AST of
 * plain strings, never markup.
 */
import { RICH_TEXT_MAX_LENGTH } from './constants'
import { parseInline } from './inline'
import type { RichBlock } from './types'

/**
 * Parses a description into paragraphs.
 *
 * @param source - Raw text from the database (untrusted)
 * @returns One block per paragraph; empty for blank input
 *
 * @example
 * ```ts
 * parseRichText('**Height:** 167 cm')
 * // [{ type: 'paragraph', children: [
 * //   { type: 'text', value: 'Height:', bold: true },
 * //   { type: 'text', value: ' 167 cm' } ] }]
 * ```
 */
export const parseRichText = (source: string): RichBlock[] => {
  const lines = source.slice(0, RICH_TEXT_MAX_LENGTH).split(/\r\n|\r|\n/)
  const blocks: RichBlock[] = []
  let current: string[] = []
  const close = () => {
    if (current.length > 0) {
      const children = parseInline(current.join('\n'))
      if (children.length > 0) blocks.push({ type: 'paragraph', children })
    }
    current = []
  }
  for (const line of lines) {
    if (line.trim() === '') close()
    else current.push(line.trim())
  }
  close()
  return blocks
}
