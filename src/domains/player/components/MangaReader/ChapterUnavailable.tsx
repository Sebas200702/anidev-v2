/**
 * ChapterUnavailable — what the reader shows when a chapter has no pages.
 *
 * @module domains/player/components/MangaReader/ChapterUnavailable
 * @remarks
 * Rendered over the cover (the media layer keeps the artwork behind the
 * scrim). While the reader is looking for chapters or pages it says so;
 * afterwards it offers a retry and the same chapter in the other languages
 * the manga has. Never mentions where chapters come from.
 */
import { languageLabel } from '@player/components/MangaDockBar/constants'
import { IconRefresh } from '@tabler/icons-react'

/** Props of {@link ChapterUnavailable}. */
export interface ChapterUnavailableProps {
  /** A retry or language switch is looking for pages right now. */
  isSearching: boolean
  /** Language the user just tried and the reader could not offer. */
  languageMiss: string | null
  /** Current language of the chapter. */
  language: string
  /** Every language the manga has. */
  languages: readonly string[]
  onRetry: () => void
  onLanguage: (language: string) => void
}

const BUTTON =
  'font-label focus-visible:outline-focus rounded-editorial inline-flex h-10 cursor-pointer items-center gap-2 border-2 px-4 text-[11px] tracking-[0.16em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2'

/** Friendly empty state of the reader. */
export function ChapterUnavailable(props: ChapterUnavailableProps) {
  const others = props.languages.filter((code) => code !== props.language)
  return (
    <div
      data-manga-unavailable
      className="bg-surface/70 absolute inset-0 z-10 grid place-items-center p-4 text-center backdrop-blur-sm"
    >
      {props.isSearching ? (
        <p
          role="status"
          className="font-label text-xs tracking-[0.16em] text-neutral-50 uppercase"
        >
          Buscando capítulos…
        </p>
      ) : (
        <div className="flex max-w-sm flex-col items-center gap-4">
          <p className="font-label text-xs tracking-[0.16em] text-neutral-50 uppercase">
            {props.languageMiss
              ? `Este capítulo aún no está en ${languageLabel(props.languageMiss)}`
              : 'Este capítulo no está disponible por ahora'}
          </p>
          <button
            type="button"
            onClick={props.onRetry}
            className={`${BUTTON} text-surface shadow-hard-sm border-neutral-50 bg-neutral-50`}
          >
            <IconRefresh aria-hidden="true" className="size-4" />
            Reintentar
          </button>
          {others.length > 0 ? (
            <div className="flex flex-wrap justify-center gap-2">
              {others.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => props.onLanguage(code)}
                  className={`${BUTTON} border-neutral-500 text-neutral-50 hover:border-neutral-50`}
                >
                  Leer en {languageLabel(code)}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
