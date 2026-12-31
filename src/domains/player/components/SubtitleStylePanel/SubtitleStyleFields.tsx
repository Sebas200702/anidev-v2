/**
 * SubtitleStyleFields — the subtitle style controls, shared by the style
 * drawer and the preferences panel.
 *
 * @module domains/player/components/SubtitleStylePanel/SubtitleStyleFields
 */
import { clientText } from '@shared/i18n/translate/client'
import type { SubtitleStyle } from '@player/types'
import {
  SIZE_RANGE,
  SUBTITLE_COLORS,
  SUBTITLE_FONTS,
} from '@player/utils/subtitle-style'
import { COLOR_SWATCH, FONT_LABEL } from './constants'
import { EdgeFields } from './EdgeFields'
import { Field, SelectBox } from './fields'

const RANGE_CLASS =
  'accent-brand-300 focus-visible:outline-focus h-4 w-full cursor-pointer focus-visible:outline-2'

/** Props of {@link SubtitleStyleFields}. */
export interface SubtitleStyleFieldsProps {
  style: SubtitleStyle
  onChange: (change: Partial<SubtitleStyle>) => void
}

/** Font, size, colour, background, edge and position. */
export function SubtitleStyleFields({
  style,
  onChange,
}: Readonly<SubtitleStyleFieldsProps>) {
  return (
    <>
      <Field label={clientText('Font')}>
        <SelectBox
          label={clientText('Font')}
          options={SUBTITLE_FONTS}
          value={style.font}
          text={FONT_LABEL}
          onSelect={(font) => onChange({ font })}
        />
      </Field>
      <Field label={clientText('Size · {percent} %', { percent: style.size })}>
        <input
          type="range"
          aria-label={clientText('Size')}
          min={SIZE_RANGE.min}
          max={SIZE_RANGE.max}
          step={5}
          value={style.size}
          onChange={(event) => onChange({ size: Number(event.target.value) })}
          className={RANGE_CLASS}
        />
      </Field>
      <Field label={clientText('Text color')}>
        <div className="flex gap-2">
          {SUBTITLE_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={clientText(COLOR_SWATCH[color].label)}
              aria-pressed={style.color === color}
              onClick={() => onChange({ color })}
              className={`focus-visible:outline-focus size-6 cursor-pointer rounded-full border-2 border-transparent focus-visible:outline-2 aria-pressed:border-neutral-50 ${COLOR_SWATCH[color].className}`}
            />
          ))}
        </div>
      </Field>
      <Field
        label={clientText('Background · {percent} %', {
          percent: Math.round(style.backgroundOpacity * 100),
        })}
      >
        <input
          type="range"
          aria-label={clientText('Background')}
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
      <EdgeFields style={style} onChange={onChange} />
      <Field label={clientText('Vertical position')}>
        <input
          type="range"
          aria-label={clientText('Vertical position')}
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
    </>
  )
}
