/**
 * Stage shown when no source of the chosen language can be played.
 *
 * @module anime/components/videojs-episode-player/exhausted-stage
 * @remarks
 * The player (and its menu) is not mounted here, so the viewer can retry or
 * pick another option from this stage. Fallback never crosses kind on its
 * own (a failed sub never turns into a hardsub or a dub unannounced): the
 * next available kind is offered here, first and highlighted.
 */
import {
  languageKey,
  nextKindOptions,
  optionLabel,
  type PlaybackLanguageOption,
} from '@player/engines/episode/languages'

/** Alternatives listed next to the highlighted one; the rest live in the menu. */
const MAX_OTHER_OPTIONS = 3

// `my-auto` on the content centers it when it fits and lets it scroll from
// the top (never clipping the heading) when it does not.
const stage =
  'flex aspect-video w-full flex-col overflow-y-auto rounded-[2px] bg-black px-4 py-4 text-center font-label text-sm text-neutral-300 sm:px-6'

const actionButton =
  'h-9.5 rounded-[2px] border-2 border-neutral-700 px-3.5 font-label text-xs uppercase tracking-[0.14em] text-neutral-300 transition-colors hover:border-neutral-400 hover:text-white focus-visible:outline-2 focus-visible:outline-brand-300 aria-pressed:border-brand-700 aria-pressed:text-white'

const primaryButton =
  'h-9.5 rounded-[2px] border-2 border-brand-700 px-3.5 font-label text-xs uppercase tracking-[0.14em] text-white transition-colors hover:border-brand-300 focus-visible:outline-2 focus-visible:outline-brand-300'

interface Props {
  languages: readonly PlaybackLanguageOption[]
  selectedKey: string | null
  onSelect: (key: string) => void
  onRetry: () => void
}

const kindTitle = (option: PlaybackLanguageOption): string =>
  option.kind === 'dub' ? 'Doblado' : 'Subtitulado'

export const ExhaustedStage = ({
  languages,
  selectedKey,
  onSelect,
  onRetry,
}: Props) => {
  const exhausted = languages.find(
    (option) => languageKey(option) === selectedKey
  )
  const [next, ...others] = nextKindOptions(languages, exhausted)
  const rest = others.slice(0, MAX_OTHER_OPTIONS)
  return (
    <output className={stage}>
      <div className="my-auto flex flex-col items-center gap-3">
        <p>Ninguna fuente de esta opción se pudo reproducir ahora mismo.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" className={actionButton} onClick={onRetry}>
            Reintentar
          </button>
          {next && (
            <button
              type="button"
              data-next-kind
              className={primaryButton}
              onClick={() => onSelect(languageKey(next))}
            >
              Probar {kindTitle(next)} · {optionLabel(next)}
            </button>
          )}
          {rest.map((option) => (
            <button
              key={languageKey(option)}
              type="button"
              className={actionButton}
              onClick={() => onSelect(languageKey(option))}
            >
              {kindTitle(option)} · {optionLabel(option)}
            </button>
          ))}
        </div>
        {others.length > rest.length && (
          <p className="text-xs text-neutral-500">
            Reintenta y elige otro idioma en el menú Idioma del reproductor.
          </p>
        )}
      </div>
    </output>
  )
}
