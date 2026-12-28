/**
 * Translation for browser scripts and React islands.
 *
 * @module shared/i18n/translate/client
 * @remarks
 * In the browser it reads the dictionary the page embeds; while an island is
 * rendered on the server it reads the one of the current request, so both
 * renders match. Call it while rendering or handling an event, never at
 * module top level (the server evaluates a module once for every language).
 */
import { format, stripSense } from '@shared/i18n/messages'

type Texts = Record<string, string>

declare global {
  var anidevServerTexts: (() => Texts | undefined) | undefined
}

let parsed: { node: Element; texts: Texts } | undefined

const pageTexts = (): Texts => {
  if (typeof document === 'undefined')
    return globalThis.anidevServerTexts?.() ?? {}
  const node = document.querySelector?.('script[data-messages="ui"]')
  if (!node) return {}
  if (parsed?.node !== node)
    parsed = { node, texts: JSON.parse(node.textContent || '{}') }
  return parsed.texts
}

export const clientText = (
  english: string,
  values: Record<string, string | number> = {}
): string => format(pageTexts()[english] ?? stripSense(english), values)
