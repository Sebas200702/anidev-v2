/**
 * CropStrengthPicker — Soft / Auto / Strong choice of the margin crop.
 *
 * @module domains/player/components/MangaReader/CropStrengthPicker
 * @remarks
 * Mockup FIG. 21: a segmented control under the "Crop margins" switch.
 */
import { clientText } from '@shared/i18n/translate/client'
import { CROP_STRENGTHS, type CropStrength } from '@player/utils/manga-visual'
import { SEGMENT } from './settings-styles'

/** Props of {@link CropStrengthPicker}. */
export interface CropStrengthPickerProps {
  value: CropStrength
  onChange: (strength: CropStrength) => void
}

const LABELS: Record<CropStrength, string> = {
  soft: 'Soft',
  auto: 'Auto',
  strong: 'Strong',
}

/** Segmented strength choice. */
export function CropStrengthPicker(props: Readonly<CropStrengthPickerProps>) {
  return (
    <fieldset className="border-border-strong rounded-editorial m-0 flex overflow-hidden border p-0">
      <legend className="sr-only">{clientText('Crop strength')}</legend>
      {CROP_STRENGTHS.map((strength) => (
        <button
          key={strength}
          type="button"
          aria-pressed={props.value === strength}
          className={SEGMENT}
          onClick={() => props.onChange(strength)}
        >
          {clientText(LABELS[strength])}
        </button>
      ))}
    </fieldset>
  )
}
