/**
 * SettingsSheet — page animation and visual settings of the reader.
 *
 * @module domains/player/components/MangaReader/SettingsSheet
 * @remarks
 * Presentational. Under reduced motion the animation choice is shown but
 * ignored, and the sheet says so.
 */
import { IconX } from '@tabler/icons-react'
import {
  PAGE_ANIMATIONS,
  type PageAnimation,
} from '@player/utils/manga-animation'
import {
  BRIGHTNESS_RANGE,
  type ReaderBackground,
  type VisualSettings,
} from '@player/utils/manga-visual'

const ANIMATION_LABELS: Record<PageAnimation, string> = {
  none: 'Ninguna',
  slide: 'Deslizar',
  fade: 'Desvanecer',
  curl: 'Pasar página',
}

const BACKGROUNDS: ReadonlyArray<[ReaderBackground, string]> = [
  ['black', 'Negro'],
  ['white', 'Blanco'],
  ['sepia', 'Sepia'],
]

/** Props of {@link SettingsSheet}. */
export interface SettingsSheetProps {
  visual: VisualSettings
  animation: PageAnimation
  isReducedMotion: boolean
  onVisual: (change: Partial<VisualSettings>) => void
  onAnimation: (animation: PageAnimation) => void
  onClose: () => void
}

const CHIP =
  'font-label focus-visible:outline-focus rounded-editorial h-9 cursor-pointer border-2 border-neutral-600 px-3 text-[11px] tracking-[0.14em] text-neutral-100 uppercase hover:border-neutral-300 focus-visible:outline-2 aria-pressed:border-neutral-50 aria-pressed:bg-neutral-50 aria-pressed:text-surface'

/** Side sheet with the reader's visual settings. */
export function SettingsSheet(props: SettingsSheetProps) {
  const { visual } = props
  return (
    <div
      role="dialog"
      aria-label="Ajustes de lectura"
      data-manga-settings
      onKeyDown={(event) => event.key === 'Escape' && props.onClose()}
      className="border-border-strong bg-surface-overlay shadow-lift absolute inset-y-0 right-0 z-20 flex w-80 max-w-full flex-col gap-5 overflow-y-auto border-l-2 p-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-on-surface text-sm font-bold uppercase">
          Ajustes de lectura
        </h3>
        <button
          type="button"
          aria-label="Cerrar ajustes"
          onClick={props.onClose}
          className="focus-visible:outline-focus cursor-pointer text-neutral-300 hover:text-neutral-50 focus-visible:outline-2"
        >
          <IconX aria-hidden="true" className="size-5" />
        </button>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
          Animación de página
        </legend>
        <div className="flex flex-wrap gap-2">
          {PAGE_ANIMATIONS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={props.animation === value}
              className={CHIP}
              onClick={() => props.onAnimation(value)}
            >
              {ANIMATION_LABELS[value]}
            </button>
          ))}
        </div>
        {props.isReducedMotion ? (
          <p className="text-on-surface-muted text-xs">
            Las animaciones están desactivadas por tu sistema.
          </p>
        ) : null}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
          Fondo
        </legend>
        <div className="flex gap-2">
          {BACKGROUNDS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={visual.background === value}
              className={CHIP}
              onClick={() => props.onVisual({ background: value })}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-2 text-sm text-neutral-100">
        <span className="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
          Brillo · {visual.brightness}%
        </span>
        <input
          type="range"
          min={BRIGHTNESS_RANGE.min}
          max={BRIGHTNESS_RANGE.max}
          value={visual.brightness}
          onChange={(event) =>
            props.onVisual({ brightness: Number(event.target.value) })
          }
          className="accent-brand-600"
        />
      </label>
      <label className="flex items-center justify-between gap-3 text-sm text-neutral-100">
        Recortar márgenes
        <input
          type="checkbox"
          checked={visual.cropMargins}
          onChange={(event) =>
            props.onVisual({ cropMargins: event.target.checked })
          }
          className="accent-brand-600 size-4"
        />
      </label>
      <label className="flex items-center justify-between gap-3 text-sm text-neutral-100">
        Filtro nocturno
        <input
          type="checkbox"
          checked={visual.nightFilter}
          onChange={(event) =>
            props.onVisual({ nightFilter: event.target.checked })
          }
          className="accent-brand-600 size-4"
        />
      </label>
    </div>
  )
}
