/**
 * @module check-conventions/rules/markup
 * Markup and styling rules for `.astro`/`.tsx`/`.ts` class strings.
 */
import { COLOR_LITERAL_EXEMPT, TABLER_IN_ASTRO_EXEMPT } from '../config'
import { findSpecifiers, lineOf } from '../specifiers'
import type { Rule, SourceFile, Violation } from '../types'
import { notStyles, regexRule, violation } from './util'

const isMarkup = (f: SourceFile) => f.ext === 'astro' || f.ext === 'tsx'
const IMG_HOMES = new Set([
  'src/shared/components/picture/picture.astro',
  'src/shared/components/picture/Picture.tsx',
])

export const noRawImg = regexRule({
  id: 'no-raw-img',
  applies: (f) => isMarkup(f) && !f.isTest && !IMG_HOMES.has(f.path),
  pick: (f) => f.template,
  pattern: /<img\b/g,
  message: () => 'raw <img>: use the Picture component',
})

export const noArbitraryTextSize = regexRule({
  id: 'no-arbitrary-text-size',
  applies: (f) => !f.isTest && notStyles(f),
  pattern:
    /(?<![\w-])(?:[\w-]+:)*text-\[(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em)\]/g,
  message: (m) => `arbitrary text size '${m[0]}': use a type token`,
})

export const noRawWhiteBlack = regexRule({
  id: 'no-raw-white-black',
  applies: (f) => !f.isTest && notStyles(f),
  pattern:
    /(?<![\w-])(?:bg|text|from|via|to|border|ring|fill|stroke)-(?:white|black)(?![\w-])/g,
  message: (m) => `raw '${m[0]}': use a design token`,
})

const NON_COLOR_ATTR =
  /(?:href|src|action|for|id|aria-[\w-]+|data-[\w-]+|name|to|from)\s*=\s*["'{`]*$/

export const noRawColorLiteral = regexRule({
  id: 'no-raw-color-literal',
  applies: (f) =>
    isMarkup(f) &&
    !f.isTest &&
    notStyles(f) &&
    !COLOR_LITERAL_EXEMPT.some((e) => e.path === f.path),
  pattern: /#[\da-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\(/g,
  accept: (m, text) => {
    if (!m[0].startsWith('#')) return true
    if (![4, 5, 7, 9].includes(m[0].length)) return false
    const idx = m.index ?? 0
    if (text[idx - 1] === '&') return false
    return !NON_COLOR_ATTR.test(text.slice(Math.max(0, idx - 40), idx))
  },
  message: (m) => `raw color '${m[0]}': use a @theme token`,
})

const FOCUS = /focus-visible:|focus-within|has-focus-visible|tabindex=["'{]-1/

export const outlineNeedsFocus: Rule = {
  id: 'outline-needs-focus',
  check(file) {
    if (file.isTest || !notStyles(file)) return []
    const out: Violation[] = []
    const text = file.template
    for (const m of text.matchAll(/(?<![\w-])outline-none(?![\w-])/g)) {
      const idx = m.index ?? 0
      const tagStart = Math.max(
        text.lastIndexOf('<', idx),
        text.lastIndexOf('\n\n', idx)
      )
      const tagEnd = text.indexOf('>', idx + 12)
      const window = text.slice(
        Math.max(tagStart, 0),
        tagEnd < 0 ? idx + 400 : tagEnd + 1
      )
      const quote = Math.max(
        text.lastIndexOf('"', idx),
        text.lastIndexOf("'", idx),
        text.lastIndexOf('`', idx)
      )
      const near =
        text.slice(Math.max(quote, 0), idx + 300).split(/["'`]/)[1] ?? ''
      if (FOCUS.test(window) || FOCUS.test(near)) continue
      out.push(
        violation(
          file,
          lineOf(text, idx),
          this.id,
          "'outline-none' without a visible focus style (focus-visible:)"
        )
      )
    }
    return out
  },
}

export const noTablerInAstro: Rule = {
  id: 'no-tabler-in-astro',
  check(file) {
    if (file.ext !== 'astro') return []
    if (TABLER_IN_ASTRO_EXEMPT.some((e) => e.path === file.path)) return []
    return findSpecifiers(file.code)
      .filter((s) => s.value.startsWith('@tabler/icons-react'))
      .map((s) =>
        violation(file, s.line, this.id, 'use <Icon> (sprite) in .astro')
      )
  },
}

export const noStyleBlock: Rule = {
  id: 'no-style-block',
  check(file) {
    if (file.ext !== 'astro') return []
    const out: Violation[] = []
    for (const m of file.template.matchAll(/<style\b([^>]*)>/g)) {
      const attrs = m[1]
      if (attrs.includes('set:html')) continue
      if (
        file.path === 'src/layouts/base-layout.astro' &&
        attrs.includes('is:inline')
      )
        continue
      out.push(
        violation(
          file,
          lineOf(file.template, m.index ?? 0),
          this.id,
          '<style> block: compose Tailwind utilities (or styles/*.css)'
        )
      )
    }
    return out
  },
}

export const componentPropsTyped: Rule = {
  id: 'component-props-typed',
  check(file) {
    if (file.ext !== 'astro' || file.path.startsWith('src/pages/')) return []
    if (!/\bAstro\.props\b/.test(file.code)) return []
    if (/\b(?:interface|type)\s+Props\b/.test(file.code)) return []
    if (/\bimport\s+type\s*\{[^}]*\bas\s+Props\b[^}]*\}/.test(file.code))
      return []
    if (/\bimport\s+type\s*\{[^}]*\bProps\b[^}]*\}/.test(file.code)) return []
    if (/\bAstro\.props\s+as\s+\w+/.test(file.code)) return []
    return [
      violation(
        file,
        lineOf(file.code, file.code.indexOf('Astro.props')),
        this.id,
        'reads Astro.props without `interface Props`'
      ),
    ]
  },
}
