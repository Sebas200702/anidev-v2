/**
 * Copy and option lists of the image settings panel (FIG. 16, 17, 20).
 *
 * @module domains/player/components/EnhanceSettings/constants
 */
import type {
  FilterLevel,
  OutputResolution,
  UpscalerId,
} from '@player/filters/types'

/** Upscaler cards: name, one-line description and cost chip. */
export const UPSCALER_CARDS: ReadonlyArray<{
  id: UpscalerId
  name: string
  hint: string
  cost: string
}> = [
  {
    id: 'off',
    name: 'Off',
    hint: 'Sin procesar. Recomendado.',
    cost: 'Por defecto',
  },
  {
    id: 'cas',
    name: 'CAS',
    hint: 'Nitidez adaptativa, muy ligero.',
    cost: 'Ligero',
  },
  {
    id: 'fsr1',
    name: 'FSR 1.0',
    hint: 'Nitidez y escalado rápido. Equilibrado.',
    cost: 'Medio',
  },
  {
    id: 'anime4k-light',
    name: 'Anime4K · Ligero',
    hint: 'Líneas más limpias en 720p.',
    cost: 'Medio',
  },
  {
    id: 'anime4k-quality',
    name: 'Anime4K · Calidad',
    hint: 'Mejor resultado, más exigente.',
    cost: 'Pesado',
  },
  {
    id: 'real-cugan',
    name: 'Real-CUGAN',
    hint: 'Reescalado con inteligencia artificial.',
    cost: 'Experimental',
  },
]

/** Four-step strength choices. */
export const LEVEL_OPTIONS: ReadonlyArray<[FilterLevel, string]> = [
  ['off', 'Off'],
  ['soft', 'Suave'],
  ['medium', 'Medio'],
  ['strong', 'Fuerte'],
]

/** Output resolution choices. */
export const OUTPUT_OPTIONS: ReadonlyArray<[OutputResolution, string]> = [
  ['auto', 'Auto'],
  [720, '720p'],
  [1080, '1080p'],
  [1440, '1440p'],
  [2160, '4K'],
]

/** Banner copy per device state. */
export const BANNER_COPY = {
  checking: {
    title: 'Comprobando tu dispositivo…',
    body: 'Un momento: vemos qué filtros puede aplicar.',
  },
  ready: {
    title: 'Filtros de imagen disponibles.',
    body: 'Los filtros usan tu tarjeta gráfica y se aplican en directo. Desactivados por defecto. La imagen en imagen muestra el video original.',
  },
  unsupported: {
    title: 'Tu dispositivo no puede aplicar filtros de imagen.',
    body: 'Tu navegador no puede usar la tarjeta gráfica (o la aceleración por hardware está desactivada). El video se reproduce sin procesar.',
  },
  remote: {
    title: 'Filtros en pausa.',
    body: 'No están disponibles mientras transmites a otra pantalla. Vuelven al terminar.',
  },
} as const
