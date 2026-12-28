/**
 * Class names and DOM builders for the gallery options.
 *
 * @module domains/user/components/onboarding-profile/picker-dom
 */
const SVG_NS = 'http://www.w3.org/2000/svg'

export const OPTION =
  'group/opt focus-visible:outline-focus flex min-w-0 cursor-pointer flex-col items-center gap-1.5 self-start rounded-md text-center focus-visible:outline-2 focus-visible:outline-offset-4'
export const FRAME =
  'group-hover/opt:shadow-hard group-aria-pressed/opt:ring-brand-500 group-aria-pressed/opt:ring-offset-surface relative block transition-shadow group-aria-pressed/opt:shadow-none! group-aria-pressed/opt:ring-3 group-aria-pressed/opt:ring-offset-3'
export const BADGE =
  'bg-brand-500 absolute hidden size-7 place-items-center rounded-full text-neutral-950 group-aria-pressed/opt:grid'
export const NAME =
  'font-heading group-hover/opt:text-focus group-aria-pressed/opt:text-focus line-clamp-2 max-w-full text-sm leading-tight font-bold transition-colors'
export const ROLE =
  'border-border-strong text-on-surface-muted font-label rounded-editorial border px-1.5 py-0.5 text-10 leading-none tracking-[0.14em] uppercase'

export const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string
) => {
  const node = document.createElement(tag)
  node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

export const checkIcon = () => {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '3')
  svg.setAttribute('stroke-linecap', 'square')
  svg.setAttribute('stroke-linejoin', 'miter')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('class', 'size-4.5')
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute('d', 'M5 12l5 5l10 -10')
  svg.append(path)
  return svg
}
