/**
 * LyricsToolbar — language toggles and timing offset over the lyrics.
 *
 * @module domains/player/components/LyricsStage/LyricsToolbar
 * @remarks
 * Original, Romaji, Español and English (plus the generic translation when
 * the API sends one) toggle independently; layers the track has no data for
 * are disabled. The offset chip nudges by 0.1 s and resets on click of its
 * value; unsynced lyrics have no offset.
 */
import { OFFSET_STEP_MS } from '@player/services/lyrics'
import type { LyricLayer } from '@player/utils/lyric-timing'
import { IconMinus, IconPlus } from '@tabler/icons-react'

/** Props of {@link LyricsToolbar}. */
export interface LyricsToolbarProps {
  layers: LyricLayer[]
  availableLayers: LyricLayer[]
  offsetMs: number
  isSynced: boolean
  onToggleLayer: (layer: LyricLayer) => void
  onNudge: (deltaMs: number) => void
  onResetOffset: () => void
}

const LABELS: Record<LyricLayer, string> = {
  original: 'Original',
  romaji: 'Romaji',
  es: 'Español',
  en: 'English',
  translation: 'Traducción',
}

const SHOWN: LyricLayer[] = ['original', 'romaji', 'es', 'en']

const BUTTON =
  'font-label focus-visible:outline-focus h-7 cursor-pointer rounded-editorial border border-neutral-500 px-2.5 text-[10px] tracking-[0.14em] text-neutral-300 uppercase hover:border-neutral-50 focus-visible:outline-2 aria-pressed:border-brand-300 aria-pressed:bg-brand-950 aria-pressed:text-editorial-ink disabled:cursor-not-allowed disabled:opacity-40'

/** Toggle group plus offset chip. */
export function LyricsToolbar(props: LyricsToolbarProps) {
  const shown = props.availableLayers.includes('translation')
    ? [...SHOWN, 'translation' as const]
    : SHOWN
  const seconds = (props.offsetMs / 1000).toFixed(1)
  return (
    <div className="flex flex-wrap items-center gap-2 px-4 pt-3">
      <fieldset className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0">
        <legend className="sr-only">Idiomas de la letra</legend>
        {shown.map((layer) => (
          <button
            key={layer}
            type="button"
            aria-pressed={props.layers.includes(layer)}
            disabled={!props.availableLayers.includes(layer)}
            onClick={() => props.onToggleLayer(layer)}
            className={BUTTON}
          >
            {LABELS[layer]}
          </button>
        ))}
      </fieldset>
      {props.isSynced ? (
        <fieldset className="font-label m-0 ml-auto flex min-w-0 items-center gap-1 border-0 p-0 text-[10px] tracking-[0.14em] text-neutral-300 uppercase">
          <legend className="sr-only">Desfase de la letra</legend>
          <button
            type="button"
            aria-label="Retrasar la letra 0,1 segundos"
            onClick={() => props.onNudge(-OFFSET_STEP_MS)}
            className={`${BUTTON} grid size-7 place-items-center px-0`}
          >
            <IconMinus aria-hidden="true" className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Restablecer desfase"
            onClick={props.onResetOffset}
            className="focus-visible:outline-focus min-w-20 cursor-pointer text-center focus-visible:outline-2"
          >
            Desfase <b className="text-neutral-50">{seconds} s</b>
          </button>
          <button
            type="button"
            aria-label="Adelantar la letra 0,1 segundos"
            onClick={() => props.onNudge(OFFSET_STEP_MS)}
            className={`${BUTTON} grid size-7 place-items-center px-0`}
          >
            <IconPlus aria-hidden="true" className="size-3.5" />
          </button>
        </fieldset>
      ) : null}
    </div>
  )
}
