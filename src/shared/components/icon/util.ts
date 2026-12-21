/**
 * Builds the page's icon sprite from the Tabler React icons.
 *
 * @module shared/components/icon/util
 * @remarks
 * Each sprite icon is rendered once to static markup and turned into a
 * `<symbol>`. Its fill/stroke paint goes on an inner `<g>`; `stroke-width`
 * is left off so the using `<svg>` (class `tabler-icon`) passes it down
 * through the `<use>` shadow tree, exactly as with inline icons.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SPRITE_ICONS } from './constants'
import type { IconComponent } from './types'

/** Outer `<svg>` attributes carried onto the symbol's `<g>`. */
const PAINT_ATTRIBUTES = [
  'fill',
  'stroke',
  'stroke-linecap',
  'stroke-linejoin',
] as const

const SPRITE_SET: ReadonlySet<IconComponent> = new Set(SPRITE_ICONS)

const toKebab = (pascal: string) =>
  pascal.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

/**
 * Symbol id of a sprite icon (`IconStarFilled` → `i-star-filled`).
 *
 * @returns The id, or `undefined` when the icon is not in the sprite
 */
export const getSpriteIconId = (icon: IconComponent): string | undefined =>
  SPRITE_SET.has(icon) && icon.displayName
    ? `i-${toKebab(icon.displayName)}`
    : undefined

/** Renders one icon as a sprite `<symbol>`. */
export const renderIconSymbol = (icon: IconComponent): string => {
  const markup = renderToStaticMarkup(createElement(icon))
  const open = markup.slice(0, markup.indexOf('>'))
  const inner = markup.slice(open.length + 1, markup.lastIndexOf('</svg>'))
  const paint = PAINT_ATTRIBUTES.flatMap((name) => {
    const value = open.match(new RegExp(` ${name}="([^"]*)"`))?.[1]
    return value ? [`${name}="${value}"`] : []
  }).join(' ')
  return `<symbol id="${getSpriteIconId(icon)}" viewBox="0 0 24 24"><g ${paint}>${inner}</g></symbol>`
}

let symbols: string | undefined

/** All sprite symbols, rendered once per server process. */
export const renderSpriteSymbols = (): string => {
  symbols ??= SPRITE_ICONS.map(renderIconSymbol).join('')
  return symbols
}
