/**
 * Lector section (FIG. 19): the reader's own preferences.
 *
 * @module domains/player/components/PrefsPanel/ReaderSection
 */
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
export function ReaderSection(props: ReaderSectionProps) {
  const { visual } = props
  return (
    <div className="flex flex-col">
      <Group title="Lectura" />
      <Row label="Ajuste de zoom">
        <Segmented
          label="Ajuste de zoom"
          options={FIT_OPTIONS}
          value={props.fit}
          text={FIT_LABEL}
          onSelect={props.onFit}
        />
      </Row>
      <Row
        label="Animación de página"
        hint="Con «reducir movimiento» del sistema, se fuerza «Ninguna»."
      >
        <Segmented
          label="Animación de página"
          options={ANIMATION_OPTIONS}
          value={props.animation}
          text={ANIMATION_LABEL}
          onSelect={props.onAnimation}
        />
      </Row>
      <Group title="Imagen y fondo" />
      <Row label="Fondo">
        <Segmented<ReaderBackground>
          label="Fondo"
          options={BACKGROUND_OPTIONS}
          value={visual.background}
          text={BACKGROUND_LABEL}
          onSelect={(background) => props.onVisual({ background })}
        />
      </Row>
      <Row label="Recortar márgenes">
        <Toggle
          label="Recortar márgenes"
          isOn={visual.cropMargins}
          onChange={(cropMargins) => props.onVisual({ cropMargins })}
        />
      </Row>
      <Row label="Brillo">
        <Slider
          label="Brillo"
          value={visual.brightness}
          min={BRIGHTNESS_RANGE.min}
          max={BRIGHTNESS_RANGE.max}
          step={5}
          unit="%"
          onChange={(brightness) => props.onVisual({ brightness })}
        />
      </Row>
      <Row label="Filtro nocturno" hint="Tono cálido y menos luz azul.">
        <Toggle
          label="Filtro nocturno"
          isOn={visual.nightFilter}
          onChange={(nightFilter) => props.onVisual({ nightFilter })}
        />
      </Row>
    </div>
  )
}
