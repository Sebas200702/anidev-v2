/**
 * Lector section (FIG. 19): the reader's own preferences.
 *
 * @module domains/player/components/PrefsPanel/ReaderSection
 */
import { clientText } from '@shared/i18n/translate/client'
import type { PageAnimation } from '@player/utils/manga-animation'
import {
  BRIGHTNESS_RANGE,
  type ReaderBackground,
  type VisualSettings,
} from '@player/utils/manga-visual'
import type { FitMode } from '@player/utils/manga-zoom'
import {
  ANIMATION_LABEL,
  ANIMATION_OPTIONS,
  BACKGROUND_LABEL,
  BACKGROUND_OPTIONS,
  FIT_LABEL,
  FIT_OPTIONS,
} from './constants'
import { Group, Row, Segmented, Slider, Toggle } from './rows'

/** Props of {@link ReaderSection}. */
export interface ReaderSectionProps {
  fit: FitMode
  animation: PageAnimation
  visual: VisualSettings
  onFit: (fit: FitMode) => void
  onAnimation: (animation: PageAnimation) => void
  onVisual: (change: Partial<VisualSettings>) => void
}

/** Zoom fit, page animation and page appearance. */
export function ReaderSection(props: Readonly<ReaderSectionProps>) {
  const { visual } = props
  return (
    <div className="flex flex-col">
      <Group title={clientText('Reading')} />
      <Row label={clientText('Zoom fit')}>
        <Segmented
          label={clientText('Zoom fit')}
          options={FIT_OPTIONS}
          value={props.fit}
          text={FIT_LABEL}
          onSelect={props.onFit}
        />
      </Row>
      <Row
        label={clientText('Page animation')}
        hint={clientText(
          "With the system 'reduce motion' setting, 'None' is forced."
        )}
      >
        <Segmented
          label={clientText('Page animation')}
          options={ANIMATION_OPTIONS}
          value={props.animation}
          text={ANIMATION_LABEL}
          onSelect={props.onAnimation}
        />
      </Row>
      <Group title={clientText('Image and background')} />
      <Row label={clientText('Background')}>
        <Segmented<ReaderBackground>
          label={clientText('Background')}
          options={BACKGROUND_OPTIONS}
          value={visual.background}
          text={BACKGROUND_LABEL}
          onSelect={(background) => props.onVisual({ background })}
        />
      </Row>
      <Row label={clientText('Trim margins')}>
        <Toggle
          label={clientText('Trim margins')}
          isOn={visual.cropMargins}
          onChange={(cropMargins) => props.onVisual({ cropMargins })}
        />
      </Row>
      <Row label={clientText('Brightness')}>
        <Slider
          label={clientText('Brightness')}
          value={visual.brightness}
          min={BRIGHTNESS_RANGE.min}
          max={BRIGHTNESS_RANGE.max}
          step={5}
          unit="%"
          onChange={(brightness) => props.onVisual({ brightness })}
        />
      </Row>
      <Row
        label={clientText('Night filter')}
        hint={clientText('Warmer tone and less blue light.')}
      >
        <Toggle
          label={clientText('Night filter')}
          isOn={visual.nightFilter}
          onChange={(nightFilter) => props.onVisual({ nightFilter })}
        />
      </Row>
    </div>
  )
}
