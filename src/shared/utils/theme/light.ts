/**
 * Fades and shadows of the light scheme; `styles/tokens.css` has the dark ones.
 *
 * @module shared/utils/theme/light
 * @remarks
 * A dark page swallows a photograph over any distance, but paper turns a long
 * fade into fog. Here the art keeps its colour and melts only at the edge,
 * over several stops so no band shows.
 */
import type { Tokens } from './scales'

const surface = (opacity: number) =>
  `color-mix(in oklab,var(--color-surface) ${opacity}%,transparent)`

export const LIGHT_LOOK: Tokens = {
  '--fade-hero': `linear-gradient(to top,var(--color-surface),${surface(93)} 16%,${surface(76)} 32%,${surface(32)} 48%,transparent 64%)`,
  '--fade-slide-top': 'none',
  '--fade-slide-bottom': `linear-gradient(to top,var(--color-surface) 8%,${surface(86)} 19%,${surface(42)} 33%,transparent 48%)`,
  '--fade-slide-side': `linear-gradient(to right,var(--color-surface) 34%,${surface(92)} 45%,${surface(64)} 54%,${surface(22)} 65%,transparent 76%)`,
  '--fade-ticket':
    'linear-gradient(to top,rgb(0 0 0 / 0.72),rgb(0 0 0 / 0.3) 45%,transparent 80%)',
  '--art-wash': '0.22',
  '--shadow-lift': '0 8px 20px rgb(18 22 40 / 0.16)',
  '--shadow-lift-lg': '0 12px 28px rgb(18 22 40 / 0.2)',
  '--drop-shadow-logo': '0 4px 10px rgb(18 22 40 / 0.18)',
  '--drop-shadow-logo-strong': '0 3px 8px rgb(18 22 40 / 0.25)',
  '--drop-shadow-art': '0 20px 30px rgb(18 22 40 / 0.25)',
}
