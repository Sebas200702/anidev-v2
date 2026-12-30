/**
 * LyricsColorField — token colour swatches of the lyrics style panel.
 *
 * @module domains/player/components/LyricsStage/LyricsColorField
 */
import { clientText } from '@shared/i18n/translate/client'
import { Field } from '@player/components/SubtitleStylePanel'
import { LYRICS_COLORS, type LyricsColor } from '@player/services/lyrics'
import { LYRICS_COLOR_SWATCH } from './lyrics-style-constants'

/** Props of {@link LyricsColorField}. */
export interface LyricsColorFieldProps {
  label: string
  value: LyricsColor
  onSelect: (color: LyricsColor) => void
}

/** A row of colour swatches; the chosen one is pressed. */
export function LyricsColorField({
  label,
  value,
  onSelect,
}: Readonly<LyricsColorFieldProps>) {
  return (
    <Field label={label}>
      <fieldset className="m-0 flex min-w-0 gap-2 border-0 p-0">
        <legend className="sr-only">{label}</legend>
        {LYRICS_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={clientText(LYRICS_COLOR_SWATCH[color].label)}
            aria-pressed={value === color}
            onClick={() => onSelect(color)}
            className={`focus-visible:outline-focus size-6 cursor-pointer rounded-full border-2 border-transparent focus-visible:outline-2 aria-pressed:border-neutral-50 ${LYRICS_COLOR_SWATCH[color].className}`}
          />
        ))}
      </fieldset>
    </Field>
  )
}
