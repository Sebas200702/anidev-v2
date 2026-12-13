/**
 * LyricsStylePanel — font, size, weight and colours of the lyrics.
 *
 * @module domains/player/components/LyricsStage/LyricsStylePanel
 * @remarks
 * Built from the subtitle panel's field components. The preview line is
 * drawn with the stage's own classes, so it follows the controls live.
 */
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
} from '@player/services/lyrics'
import type { LyricsStyle } from '@player/services/lyrics'
import { LyricsColorField } from './LyricsColorField'
import {
  LYRICS_BACKGROUND_LABEL,
  LYRICS_FONT_LABEL,
  LYRICS_WEIGHT_LABEL,
} from './lyrics-style-constants'

const RANGE_CLASS =
  'accent-brand-300 focus-visible:outline-focus h-4 w-full cursor-pointer focus-visible:outline-2'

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
  previewText = 'When the music starts',
  onChange,
  onReset,
  onClose,
  hasBackground = false,
}: Readonly<LyricsStylePanelProps>) {
  return (
    <section
      aria-label="Lyrics style"
      data-lyrics-style-panel
      className="bg-surface-raised pointer-events-auto absolute top-14 right-4 z-30 flex max-h-[calc(100%-4.5rem)] w-[22rem] max-w-[calc(100%-2rem)] in-data-[karaoke-stage]:max-h-[calc(100%-10.5rem)] flex-col gap-3.5 overflow-y-auto border-2 border-neutral-700 p-3.5"
    >
      <h4 className="font-label text-sm font-bold tracking-[0.14em] text-neutral-50 uppercase">
        Lyrics style
      </h4>
      <div
        aria-hidden="true"
        data-lyrics-style-preview
        className="lyric-line shrink-0 overflow-hidden"
        data-state="plain"
      >
        <span className="lyric-body">
          <span className="lyric-main">{previewText}</span>
          <em className="lyric-tr">Translation sample</em>
        </span>
      </div>
      <Field label="Font">
        <SelectBox
          label="Font"
          options={LYRICS_FONTS}
          value={style.font}
          text={LYRICS_FONT_LABEL}
          onSelect={(font) => onChange({ font })}
        />
      </Field>
      <Field label={`Size · ${Math.round(style.size * 100)} %`}>
        <input
          type="range"
          aria-label="Size"
          {...LYRICS_SIZE_RANGE}
          value={style.size}
          onChange={(event) => onChange({ size: Number(event.target.value) })}
          className={RANGE_CLASS}
        />
      </Field>
      <Field label="Weight">
        <Segmented
          label="Weight"
          options={WEIGHT_KEYS}
          value={`${style.weight}`}
          text={LYRICS_WEIGHT_LABEL}
          onSelect={(weight) =>
            onChange({ weight: Number(weight) as LyricsStyle['weight'] })
          }
        />
      </Field>
      <LyricsColorField
        label="Sung line color"
        value={style.activeColor}
        onSelect={(activeColor) => onChange({ activeColor })}
      />
      <LyricsColorField
        label="Other lines color"
        value={style.inactiveColor}
        onSelect={(inactiveColor) => onChange({ inactiveColor })}
      />
      <Field
        label={`Translation size · ${Math.round(style.translationSize * 100)} %`}
      >
        <input
          type="range"
          aria-label="Translation size"
          {...LYRICS_TRANSLATION_RANGE}
          value={style.translationSize}
          onChange={(event) =>
            onChange({ translationSize: Number(event.target.value) })
          }
          className={RANGE_CLASS}
        />
      </Field>
      <LyricsColorField
        label="Translation color"
        value={style.translationColor}
        onSelect={(translationColor) => onChange({ translationColor })}
      />
      {hasBackground ? (
        <Field label="Background">
          <Segmented
            label="Background"
            options={LYRICS_BACKGROUNDS}
            value={style.background}
            text={LYRICS_BACKGROUND_LABEL}
            onSelect={(background) => onChange({ background })}
          />
        </Field>
      ) : null}
      <div className="mt-auto flex gap-2">
        <button
          type="button"
          onClick={onReset}
          className="button-ghost focus-visible:outline-focus h-9 cursor-pointer px-3 text-xs focus-visible:outline-2"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={onClose}
          className="button-primary focus-visible:outline-focus h-9 flex-1 cursor-pointer text-xs focus-visible:outline-2"
        >
          Done
        </button>
      </div>
    </section>
  )
}
