/**
 * LyricsStylePanel — font, size, weight and colours of the lyrics.
 *
 * @module domains/player/components/LyricsStage/LyricsStylePanel
 * @remarks
 * Built from the subtitle panel's field components. The preview line is
 * drawn with the stage's own classes, so it follows the controls live.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  Field,
  Segmented,
  SelectBox,
} from '@player/components/SubtitleStylePanel'
import {
  LYRICS_BACKGROUNDS,
  LYRICS_FONTS,
  LYRICS_SIZE_RANGE,
  LYRICS_TRANSLATION_RANGE,
  LYRICS_WEIGHTS,
  type LyricsStyle,
} from '@player/services/lyrics'
import { LyricsColorField } from './LyricsColorField'
import { LyricsRange } from './LyricsRange'
import { LyricsStyleActions } from './LyricsStyleActions'
import { LyricsStylePreview } from './LyricsStylePreview'
import {
  LYRICS_BACKGROUND_LABEL,
  LYRICS_FONT_LABEL,
  LYRICS_WEIGHT_LABEL,
} from './lyrics-style-constants'

const WEIGHT_KEYS = LYRICS_WEIGHTS.map(
  String
) as `${(typeof LYRICS_WEIGHTS)[number]}`[]

/** Props of {@link LyricsStylePanel}. */
export interface LyricsStylePanelProps {
  style: LyricsStyle
  /** Text of the live preview: the sung line. */
  previewText?: string
  onChange: (change: Partial<LyricsStyle>) => void
  onReset: () => void
  onClose: () => void
  /** Shows the background control (fullscreen karaoke only). */
  hasBackground?: boolean
}

/** Controls of the lyrics style. */
export function LyricsStylePanel({
  style,
  previewText = clientText('When the music starts'),
  onChange,
  onReset,
  onClose,
  hasBackground = false,
}: Readonly<LyricsStylePanelProps>) {
  return (
    <section
      aria-label={clientText('Lyrics style')}
      data-lyrics-style-panel
      className="bg-surface-raised pointer-events-auto absolute top-14 right-4 z-30 flex max-h-[calc(100%-4.5rem)] w-[22rem] max-w-[calc(100%-2rem)] in-data-[karaoke-stage]:max-h-[calc(100%-10.5rem)] flex-col gap-3.5 overflow-y-auto border-2 border-neutral-700 p-3.5"
    >
      <h4 className="font-label text-sm font-bold tracking-[0.14em] text-neutral-50 uppercase">
        {clientText('Lyrics style')}
      </h4>
      <LyricsStylePreview text={previewText} />
      <Field label={clientText('Font')}>
        <SelectBox
          label={clientText('Font')}
          options={LYRICS_FONTS}
          value={style.font}
          text={LYRICS_FONT_LABEL}
          onSelect={(font) => onChange({ font })}
        />
      </Field>
      <Field
        label={clientText('Size · {percent} %', {
          percent: Math.round(style.size * 100),
        })}
      >
        <LyricsRange
          label={clientText('Size')}
          range={LYRICS_SIZE_RANGE}
          value={style.size}
          onSelect={(size) => onChange({ size })}
        />
      </Field>
      <Field label={clientText('Weight')}>
        <Segmented
          label={clientText('Weight')}
          options={WEIGHT_KEYS}
          value={`${style.weight}`}
          text={LYRICS_WEIGHT_LABEL}
          onSelect={(weight) =>
            onChange({ weight: Number(weight) as LyricsStyle['weight'] })
          }
        />
      </Field>
      <LyricsColorField
        label={clientText('Sung line color')}
        value={style.activeColor}
        onSelect={(activeColor) => onChange({ activeColor })}
      />
      <LyricsColorField
        label={clientText('Other lines color')}
        value={style.inactiveColor}
        onSelect={(inactiveColor) => onChange({ inactiveColor })}
      />
      <Field
        label={clientText('Translation size · {percent} %', {
          percent: Math.round(style.translationSize * 100),
        })}
      >
        <LyricsRange
          label={clientText('Translation size')}
          range={LYRICS_TRANSLATION_RANGE}
          value={style.translationSize}
          onSelect={(translationSize) => onChange({ translationSize })}
        />
      </Field>
      <LyricsColorField
        label={clientText('Translation color')}
        value={style.translationColor}
        onSelect={(translationColor) => onChange({ translationColor })}
      />
      {hasBackground ? (
        <Field label={clientText('Background')}>
          <Segmented
            label={clientText('Background')}
            options={LYRICS_BACKGROUNDS}
            value={style.background}
            text={LYRICS_BACKGROUND_LABEL}
            onSelect={(background) => onChange({ background })}
          />
        </Field>
      ) : null}
      <LyricsStyleActions onReset={onReset} onClose={onClose} />
    </section>
  )
}
