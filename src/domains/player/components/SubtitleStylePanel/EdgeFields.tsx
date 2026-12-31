/**
 * EdgeFields — text edge controls of the subtitle style panel.
 *
 * @module domains/player/components/SubtitleStylePanel/EdgeFields
 * @remarks
 * «Edge» (None / Outline / Shadow) is derived from the stored `outline`
 * (width, `none` = off) and `edge` (style); width and colour only show while
 * an edge is on. An edge colour equal to the text colour is allowed.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { SubtitleStyle } from '@player/types'
import { SUBTITLE_EDGE_COLORS } from '@player/utils/subtitle-style'
import {
  EDGE_COLOR_SWATCH,
  EDGE_MODE_LABEL,
  EDGE_MODES,
  EDGE_WIDTHS,
  type EdgeMode,
  OUTLINE_LABEL,
} from './constants'
import { Field, Segmented } from './fields'

/** Props of {@link EdgeFields}. */
export interface EdgeFieldsProps {
  style: SubtitleStyle
  onChange: (change: Partial<SubtitleStyle>) => void
}

/** Edge mode, plus width and colour while the edge is on. */
export function EdgeFields({ style, onChange }: Readonly<EdgeFieldsProps>) {
  const mode: EdgeMode = style.outline === 'none' ? 'none' : style.edge
  const selectMode = (next: EdgeMode) => {
    if (next === 'none') return onChange({ outline: 'none' })
    onChange({
      edge: next,
      outline: style.outline === 'none' ? 'thin' : style.outline,
    })
  }
  return (
    <>
      <Field label={clientText('Edge')}>
        <Segmented
          label={clientText('Edge')}
          options={EDGE_MODES}
          value={mode}
          text={EDGE_MODE_LABEL}
          onSelect={selectMode}
        />
      </Field>
      {mode !== 'none' && (
        <>
          <Field label={clientText('Edge width')}>
            <Segmented
              label={clientText('Edge width')}
              options={EDGE_WIDTHS}
              value={style.outline as (typeof EDGE_WIDTHS)[number]}
              text={OUTLINE_LABEL}
              onSelect={(outline) => onChange({ outline })}
            />
          </Field>
          <Field label={clientText('Edge color')}>
            <div className="flex gap-2">
              {SUBTITLE_EDGE_COLORS.map((edgeColor) => (
                <button
                  key={edgeColor}
                  type="button"
                  aria-label={clientText(EDGE_COLOR_SWATCH[edgeColor].label)}
                  aria-pressed={style.edgeColor === edgeColor}
                  onClick={() => onChange({ edgeColor })}
                  className={`focus-visible:outline-focus size-6 cursor-pointer rounded-full border-2 border-neutral-500 focus-visible:outline-2 aria-pressed:border-brand-300 ${EDGE_COLOR_SWATCH[edgeColor].className}`}
                />
              ))}
            </div>
          </Field>
        </>
      )}
    </>
  )
}
