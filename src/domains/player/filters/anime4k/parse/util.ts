/**
 * Parser of the mpv user shader format used by Anime4K.
 *
 * @module domains/player/filters/anime4k/parse/util
 */
import type { HookPass, TextureSize } from '@player/filters/anime4k/types'

const DIRECTIVE_PREFIX = '//!'

/** Splits a `//!KEY value` line; `null` when it is not a directive. */
const readDirective = (line: string): [string, string] | null => {
  if (!line.startsWith(DIRECTIVE_PREFIX)) return null
  let end = DIRECTIVE_PREFIX.length
  while (end < line.length && /\w/.test(line[end])) end += 1
  if (end === DIRECTIVE_PREFIX.length) return null
  return [line.slice(DIRECTIVE_PREFIX.length, end), line.slice(end)]
}

const emptyPass = (desc: string): HookPass => ({
  desc,
  binds: [],
  save: '',
  width: '',
  height: '',
  when: null,
  body: '',
})

/** Applies one `//!KEY value` directive to the pass being read. */
const applyDirective = (pass: HookPass, key: string, value: string) => {
  const text = value.trim()
  if (key === 'BIND') pass.binds.push(text)
  else if (key === 'SAVE') pass.save = text
  else if (key === 'WIDTH') pass.width = text
  else if (key === 'HEIGHT') pass.height = text
  else if (key === 'WHEN') pass.when = text
}

/**
 * Splits a shader file into passes, one per `//!DESC` block.
 *
 * @remarks Text before the first `//!DESC` (the licence) is dropped.
 */
export function parseHooks(text: string): HookPass[] {
  const hooks: HookPass[] = []
  let current: HookPass | null = null
  let body: string[] = []
  const close = () => {
    if (current) hooks.push({ ...current, body: body.join('\n').trim() })
    body = []
  }
  for (const line of text.split(/\r?\n/)) {
    const directive = readDirective(line)
    if (!directive) {
      if (current) body.push(line)
      continue
    }
    const [key, value] = directive
    if (key === 'DESC') {
      close()
      current = emptyPass(value.trim())
    } else if (current) applyDirective(current, key, value)
  }
  close()
  return hooks
}

const NAME_SIZE = /^(\w+)\.([wh])$/
const NUMBER_TOKEN = /^-?\d+(\.\d+)?$/

const OPERATORS = new Map<string, (a: number, b: number) => number>([
  ['+', (a, b) => a + b],
  ['-', (a, b) => a - b],
  ['*', (a, b) => a * b],
  ['/', (a, b) => a / b],
  ['>', (a, b) => (a > b ? 1 : 0)],
  ['<', (a, b) => (a < b ? 1 : 0)],
])

const evalToken = (
  token: string,
  stack: number[],
  sizes: Record<string, TextureSize>,
  expression: string
) => {
  const named = NAME_SIZE.exec(token)
  if (named) {
    const size = sizes[named[1]]
    if (!size) throw new Error(`unknown texture in expression: ${token}`)
    stack.push(named[2] === 'w' ? size.width : size.height)
    return
  }
  if (NUMBER_TOKEN.test(token)) {
    stack.push(Number(token))
    return
  }
  const operate = OPERATORS.get(token)
  if (!operate) throw new Error(`unsupported token in expression: ${token}`)
  const b = stack.pop()
  const a = stack.pop()
  if (a === undefined || b === undefined) {
    throw new Error(`malformed expression: ${expression}`)
  }
  stack.push(operate(a, b))
}

/**
 * Evaluates an RPN expression such as `conv2d_tf.w 2 *`.
 *
 * @param sizes Texture sizes by name (`MAIN`, `OUTPUT`, saved textures).
 * @returns The value; comparisons give 1 or 0 and `*` doubles as AND.
 */
export function evalExpression(
  expression: string,
  sizes: Record<string, TextureSize>
): number {
  const stack: number[] = []
  for (const token of expression.split(/\s+/).filter(Boolean))
    evalToken(token, stack, sizes, expression)
  const [value] = stack
  if (stack.length !== 1) throw new Error(`malformed expression: ${expression}`)
  return value
}
