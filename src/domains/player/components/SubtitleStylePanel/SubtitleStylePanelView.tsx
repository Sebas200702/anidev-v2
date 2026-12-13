/**
 * SubtitleStylePanelView — the «Estilo de subtítulos» drawer, presentational.
 *
 * @module domains/player/components/SubtitleStylePanel/SubtitleStylePanelView
 * @remarks
 * FIG. 19: a 300 px drawer on the right of the video with font, size, text
 * colour, background, outline and vertical position. The live preview is the
 * real subtitle overlay behind it, so this view holds controls only.
 */
import type { SubtitleStyle } from '@player/types'
import {
  SIZE_RANGE,
  SUBTITLE_COLORS,
  SUBTITLE_FONTS,
  SUBTITLE_OUTLINES,
} from '@player/utils/subtitle-style'
import { IconX } from '@tabler/icons-react'
import { COLOR_SWATCH, FONT_LABEL, OUTLINE_LABEL } from './constants'
import { Field, Segmented } from './fields'

/** Props of {@link SubtitleStylePanelView}. */
export interface SubtitleStylePanelViewProps {
  style: SubtitleStyle
  onChange: (change: Partial<SubtitleStyle>) => void
  onReset: () => void
  onClose: () => void
}

const RANGE_CLASS =
  'accent-brand-300 focus-visible:outline-focus h-4 w-full cursor-pointer focus-visible:outline-2'

/** Controls of the subtitle style. */
export function SubtitleStylePanelView({
  style,
  onChange,
  onReset,
  onClose,
}: SubtitleStylePanelViewProps) {
  return (
    <aside
      aria-label="Estilo de subtítulos"
      data-subtitle-style-panel
      className="bg-surface-raised pointer-events-auto absolute inset-y-0 right-0 z-30 flex w-[300px] max-w-full flex-col gap-3.5 overflow-y-auto border-l-2 border-neutral-700 p-3.5"
    >
      <div className="flex items-center gap-2">
        <h4 className="font-label flex-1 text-sm font-bold tracking-[0.14em] text-neutral-50 uppercase">
          Estilo de subtítulos
        </h4>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="focus-visible:outline-focus cursor-pointer text-neutral-300 hover:text-neutral-50 focus-visible:outline-2"
        >
          <IconX aria-hidden="true" className="size-[18px]" />
        </button>
      </div>
      <Field label="Fuente">
        <Segmented
          label="Fuente"
          options={SUBTITLE_FONTS}
          value={style.font}
          text={FONT_LABEL}
          onSelect={(font) => onChange({ font })}
        />
      </Field>
      <Field label={`Tamaño · ${style.size} %`}>
        <input
          type="range"
          aria-label="Tamaño"
          min={SIZE_RANGE.min}
          max={SIZE_RANGE.max}
          step={5}
          value={style.size}
          onChange={(event) => onChange({ size: Number(event.target.value) })}
          className={RANGE_CLASS}
        />
      </Field>
      <Field label="Color del texto">
        <div className="flex gap-2">
          {SUBTITLE_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={COLOR_SWATCH[color].label}
              aria-pressed={style.color === color}
              onClick={() => onChange({ color })}
              className={`focus-visible:outline-focus size-6 cursor-pointer rounded-full border-2 border-transparent focus-visible:outline-2 aria-pressed:border-neutral-50 ${COLOR_SWATCH[color].className}`}
            />
          ))}
        </div>
      </Field>
      <Field label={`Fondo · ${Math.round(style.backgroundOpacity * 100)} %`}>
        <input
          type="range"
          aria-label="Fondo"
          min={0}
          max={100}
          step={5}
          value={Math.round(style.backgroundOpacity * 100)}
          onChange={(event) =>
            onChange({ backgroundOpacity: Number(event.target.value) / 100 })
          }
          className={RANGE_CLASS}
        />
      </Field>
      <Field label="Contorno">
        <Segmented
          label="Contorno"
          options={SUBTITLE_OUTLINES}
          value={style.outline}
          text={OUTLINE_LABEL}
          onSelect={(outline) => onChange({ outline })}
        />
      </Field>
      <Field label="Posición vertical">
        <input
          type="range"
          aria-label="Posición vertical"
          min={0}
          max={100}
          step={5}
          value={style.position}
          onChange={(event) =>
            onChange({ position: Number(event.target.value) })
          }
          className={RANGE_CLASS}
        />
      </Field>
      <div className="mt-auto flex gap-2">
        <button
          type="button"
          onClick={onReset}
          className="button-ghost focus-visible:outline-focus h-9 cursor-pointer px-3 text-xs focus-visible:outline-2"
        >
          Restablecer
        </button>
        <button
          type="button"
          onClick={onClose}
          className="button-primary focus-visible:outline-focus h-9 flex-1 cursor-pointer text-xs focus-visible:outline-2"
        >
          Listo
        </button>
      </div>
    </aside>
  )
}
