/**
 * Icon buttons of the picture-in-picture bar.
 *
 * @module domains/player/engines/episode/pip/button
 */

type PipIcon = 'back' | 'toggle' | 'forward' | 'close'

const SVG_NS = 'http://www.w3.org/2000/svg'

/** Tabler outline paths, 24x24. */
const PATHS: Record<PipIcon, string[]> = {
  back: ['M11 7l-5 5l5 5', 'M17 7l-5 5l5 5'],
  toggle: ['M7 4v16l13 -8z'],
  forward: ['M7 7l5 5l-5 5', 'M13 7l5 5l-5 5'],
  close: ['M18 6l-12 12', 'M6 6l12 12'],
}

const BUTTON_CLASS =
  'grid size-9 cursor-pointer place-items-center rounded-editorial text-neutral-50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2'

/**
 * @param doc - The pop-up document (not the page's)
 * @param icon - Which icon to draw
 * @param label - Accessible name
 * @param onPress - Click handler
 */
export const pipButton = (
  doc: Document,
  icon: PipIcon,
  label: string,
  onPress: () => void
): HTMLButtonElement => {
  const button = doc.createElement('button')
  button.type = 'button'
  button.className = BUTTON_CLASS
  button.ariaLabel = label
  button.title = label
  const svg = doc.createElementNS(SVG_NS, 'svg')
  for (const [name, value] of Object.entries({
    width: '20',
    height: '20',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.75',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  }))
    svg.setAttribute(name, value)
  for (const d of PATHS[icon]) {
    const path = doc.createElementNS(SVG_NS, 'path')
    path.setAttribute('d', d)
    svg.append(path)
  }
  button.append(svg)
  button.addEventListener('click', onPress)
  return button
}
