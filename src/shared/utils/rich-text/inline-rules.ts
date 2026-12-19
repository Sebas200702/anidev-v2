/**
 * Per-construct inline rules (bold, italic, spoiler, link). Each returns the
 * next cursor position, or `undefined` when the construct does not start here.
 *
 * @module shared/utils/rich-text/inline-rules
 * @remarks `parseInline` is imported lazily by call (circular with `./inline`).
 */
import { parseInline } from './inline'
import {
  type ParseCtx,
  findTargetEnd,
  flushText,
  isSpace,
  isWord,
  nextCloser,
  toLink,
} from './inline-scan'

export const tryParseBold = (ctx: ParseCtx, i: number): number | undefined => {
  if (ctx.src[i] !== '*' || ctx.src[i + 1] !== '*') return undefined
  const end = isSpace(ctx.src[i + 2]) ? -1 : nextCloser(ctx, '**', i + 3)
  if (end > 0) {
    flushText(ctx)
    ctx.out.push(
      ...parseInline(
        ctx.src.slice(i + 2, end),
        { ...ctx.marks, bold: true },
        ctx.depth + 1,
        ctx.inLink
      )
    )
    return end + 2
  }
  ctx.buffer += '**'
  return i + 2
}

export const tryParseItalic = (
  ctx: ParseCtx,
  i: number
): number | undefined => {
  const char = ctx.src[i]
  const next = ctx.src[i + 1]
  const prev = ctx.src[i - 1]
  const isStar = char === '*' && !isSpace(next) && prev !== '*'
  const isUnder = char === '_' && !isSpace(next) && !isWord(prev)
  if (!isStar && !isUnder) return undefined
  const end = nextCloser(ctx, char as '*' | '_', i + 2)
  if (end <= 0) return undefined
  flushText(ctx)
  ctx.out.push(
    ...parseInline(
      ctx.src.slice(i + 1, end),
      { ...ctx.marks, italic: true },
      ctx.depth + 1,
      ctx.inLink
    )
  )
  return end + 1
}

export const tryParseSpoiler = (
  ctx: ParseCtx,
  i: number
): number | undefined => {
  if (ctx.src[i] !== '~' || ctx.src[i + 1] !== '!' || !ctx.spoilerOpen) {
    return undefined
  }
  const end = ctx.src.indexOf('!~', i + 2)
  if (end >= 0) return end + 2
  ctx.spoilerOpen = false
  return undefined
}

export const tryParseLink = (ctx: ParseCtx, i: number): number | undefined => {
  if (ctx.src[i] !== '[' || ctx.inLink) return undefined
  const close = ctx.brackets.get(i)
  if (close === undefined || ctx.src[close + 1] !== '(') return undefined
  const targetEnd = findTargetEnd(ctx.src, close + 1)
  if (targetEnd <= 0) return undefined
  const link = toLink(
    parseInline(
      ctx.src.slice(i + 1, close),
      { ...ctx.marks },
      ctx.depth + 1,
      true
    ),
    ctx.src.slice(close + 2, targetEnd)
  )
  if (!link) return undefined
  flushText(ctx)
  ctx.out.push(link)
  return targetEnd + 1
}
