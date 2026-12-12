/**
 * Menu contents of the episode tickets: language, quality and speed.
 *
 * @module domains/player/components/EpisodeDockBar/TicketMenus
 * @remarks
 * Plain product copy. The manual server list only appears under "Avanzado"
 * of the language menu and only when there is more than one.
 */
import { MENU_HEADING_CLASS, MenuItem } from '@player/components/TicketMenu'
import { PLAYBACK_RATES } from '@player/constants'
import {
  languageKey,
  optionLabel,
  type PlaybackLanguageOption,
} from '@player/engines/episode/languages'
import type { ServerEntry } from '@player/engines/episode/session'
import type { EpisodeSubtitle } from '@player/engines/episode/types'

const KIND_LABEL = { sub: 'Sub', hardsub: 'Hardsub', dub: 'Dub' } as const
const KIND_ORDER = ['sub', 'hardsub', 'dub'] as const

/** Props of {@link LanguageMenuContent}. */
export interface LanguageMenuProps {
  languages: readonly PlaybackLanguageOption[]
  selectedKey: string | null
  subtitles: readonly EpisodeSubtitle[]
  subtitleLanguage: string | null
  servers: readonly ServerEntry[]
  activeServerId: number | null
  onSelectLanguage: (key: string) => void
  onSelectSubtitle: (language: string | null) => void
  onSelectServer: (id: number) => void
}

/** Mode tabs, language list, subtitle tracks and the advanced server pick. */
export function LanguageMenuContent(props: LanguageMenuProps) {
  const { languages, selectedKey } = props
  const selected = languages.find((o) => languageKey(o) === selectedKey)
  const kinds = KIND_ORDER.filter((kind) =>
    languages.some((option) => option.kind === kind)
  )
  const inKind = languages.filter((o) => o.kind === selected?.kind)
  const pickKind = (kind: (typeof KIND_ORDER)[number]) => {
    const options = languages.filter((o) => o.kind === kind)
    const next =
      options.find((o) => o.language === selected?.language) ?? options[0]
    if (next) props.onSelectLanguage(languageKey(next))
  }
  return (
    <>
      {kinds.length > 1 ? (
        <div className="flex gap-4 border-b border-neutral-700 px-3 pt-1 pb-1.5">
          {kinds.map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={kind === selected?.kind}
              onClick={() => pickKind(kind)}
              className="font-label focus-visible:outline-focus aria-pressed:border-brand-300 cursor-pointer border-b-2 border-transparent text-[11px] tracking-[0.16em] text-neutral-400 uppercase focus-visible:outline-2 aria-pressed:text-neutral-50"
            >
              {KIND_LABEL[kind]}
            </button>
          ))}
        </div>
      ) : null}
      <p className={MENU_HEADING_CLASS}>Idioma</p>
      {inKind.map((option) => (
        <MenuItem
          key={languageKey(option)}
          isChecked={languageKey(option) === selectedKey}
          onSelect={() => props.onSelectLanguage(languageKey(option))}
        >
          {optionLabel(option)}
        </MenuItem>
      ))}
      {props.subtitles.length > 0 ? (
        <>
          <p className={MENU_HEADING_CLASS}>Subtítulos</p>
          <MenuItem
            isChecked={props.subtitleLanguage === null}
            onSelect={() => props.onSelectSubtitle(null)}
          >
            Ninguno
          </MenuItem>
          {props.subtitles.map((track) => (
            <MenuItem
              key={track.src}
              isChecked={props.subtitleLanguage === track.srcLang}
              onSelect={() => props.onSelectSubtitle(track.srcLang)}
            >
              {track.label}
            </MenuItem>
          ))}
        </>
      ) : null}
      {props.servers.length > 1 ? (
        <>
          <p className={MENU_HEADING_CLASS}>Avanzado · Servidor</p>
          {props.servers.map((server) => (
            <MenuItem
              key={server.id}
              isChecked={server.id === props.activeServerId}
              onSelect={() => props.onSelectServer(server.id)}
            >
              {server.name}
            </MenuItem>
          ))}
        </>
      ) : null}
    </>
  )
}

/** Props of {@link QualityMenuContent}. */
export interface QualityMenuProps {
  heights: readonly number[]
  quality: 'auto' | number
  onSelect: (quality: 'auto' | number) => void
}

/** Auto plus every available quality, highest first. */
export function QualityMenuContent({
  heights,
  quality,
  onSelect,
}: QualityMenuProps) {
  return (
    <>
      <MenuItem
        isChecked={quality === 'auto'}
        onSelect={() => onSelect('auto')}
      >
        Auto
      </MenuItem>
      {heights.map((height) => (
        <MenuItem
          key={height}
          isChecked={quality === height}
          onSelect={() => onSelect(height)}
        >
          {height}p
        </MenuItem>
      ))}
    </>
  )
}

/** Props of {@link RateMenuContent}. */
export interface RateMenuProps {
  rate: number
  onSelect: (rate: number) => void
}

/** Speeds from 0.25x to 2x. */
export function RateMenuContent({ rate, onSelect }: RateMenuProps) {
  return (
    <>
      {PLAYBACK_RATES.map((option) => (
        <MenuItem
          key={option}
          isChecked={rate === option}
          onSelect={() => onSelect(option)}
        >
          {option}×
        </MenuItem>
      ))}
    </>
  )
}
