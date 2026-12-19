/**
 * Tabler glyphs of the cards, the same components the pages render.
 *
 * @module domains/seo/services/og-image/template/icons
 * @remarks The icons are React components; they are rendered once to static
 * SVG markup and embedded as `<img>` data URIs (satori has no React
 * runtime). Each glyph, colour and stroke is memoized per process.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { TablerIcon } from '@tabler/icons-react'

const cache = new Map<string, string>()

/**
 * Data URI of a Tabler icon.
 *
 * @param Icon - Tabler component
 * @param color - Stroke (or fill, for filled icons) colour
 * @param stroke - Stroke width, as the page passes it
 */
export const iconUri = (
  Icon: TablerIcon,
  color: string,
  stroke = 2
): string => {
  const key = `${Icon.displayName}|${color}|${stroke}`
  let uri = cache.get(key)
  if (!uri) {
    const svg = renderToStaticMarkup(
      createElement(Icon, { size: 24, color, stroke })
    )
    uri = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
    cache.set(key, uri)
  }
  return uri
}

export { IconStarFilled } from '@tabler/icons-react'
