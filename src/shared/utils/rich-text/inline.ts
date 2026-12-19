/**
 * Inline parser: marks, links and spoilers inside one paragraph.
 *
 * @module shared/utils/rich-text/inline
 * @remarks
 * Linear by construction: closing delimiters and bracket pairs are indexed in
 * one pass per slice, and nesting is capped, so hostile input (thousands of
 * unclosed markers) cannot trigger quadratic scans. Unmatched markers stay
 * literal text.
 */
import { RICH_TEXT_MAX_DEPTH } from './constants'
import {
  tryParseBold,
  tryParseItalic,
  tryParseLink,
  tryParseSpoiler,
} from './inline-rules'
import {
  type Marks,
  type ParseCtx,
  flushText,
  indexBrackets,
  indexClosers,
  mergeText,
  textNode,
} from './inline-scan'
import type { RichInline } from './types'

const stepInline = (ctx: ParseCtx, i: number): number => {
  if (ctx.src[i] === '\n') {
    flushText(ctx)
    ctx.out.push(ctx.inLink ? textNode(' ', ctx.marks) : { type: 'break' })
    return i + 1
  }
  if (ctx.depth < RICH_TEXT_MAX_DEPTH) {
    const next =
      tryParseBold(ctx, i) ??
      tryParseItalic(ctx, i) ??
      tryParseSpoiler(ctx, i) ??
      tryParseLink(ctx, i)
    if (next !== undefined) return next
  }
  ctx.buffer += ctx.src[i]
  return i + 1
}

/**
 * Parses the inline syntax of one paragraph.
 *
 * @param src - Paragraph text; `\n` becomes a break
 * @param marks - Marks inherited from the enclosing node
 * @param depth - Current nesting depth
 * @param inLink - Inside link text, where links and breaks are not allowed
 */
export const parseInline = (
  src: string,
  marks: Marks = {},
  depth = 0,
  inLink = false
): RichInline[] => {
  const ctx: ParseCtx = {
    parse: parseInline,
    src,
    marks,
    depth,
    inLink,
    closers: indexClosers(src),
    brackets: indexBrackets(src),
    cursor: { '**': 0, '*': 0, _: 0 },
    spoilerOpen: true,
    out: [],
    buffer: '',
  }
  let i = 0
  while (i < src.length) {
    i = stepInline(ctx, i)
  }
  flushText(ctx)
  return mergeText(ctx.out)
}
