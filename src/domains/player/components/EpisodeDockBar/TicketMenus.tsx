/**
 * Language menu content of the episode tickets (quality and speed live in
 * `SimpleMenus`).
 *
 * @module domains/player/components/EpisodeDockBar/TicketMenus
 * @remarks
 * Mode tabs, audio list and subtitle list come from the language matrix
 * (FIG. 03): combinations that cannot work together stay visible, disabled,
 * with a plain reason. The manual server list only appears under "Avanzado"
 * and only when there is more than one.
 */
import { MENU_HEADING_CLASS, MenuItem } from '@player/components/TicketMenu'
import type { PlaybackLanguageOption } from '@player/engines/episode/languages'
import {
  buildLanguageMatrix,
  type EpisodeMode,
  type MatrixEntry,
  pickMode,
} from '@player/engines/episode/matrix'
import type { ServerEntry } from '@player/engines/episode/session'
import type { EpisodeSubtitle } from '@player/engines/episode/types'

const MODE_LABEL: Record<EpisodeMode, string> = {
  sub: 'SUB',
  hardsub: 'HARDSUB',
  dub: 'DUB',
}

/** Props of {@link LanguageMenuContent}. */
export interface LanguageMenuProps {
  languages: readonly PlaybackLanguageOption[]
  selectedKey: string | null
  subtitles: readonly EpisodeSubtitle[]
  subtitleLanguage: string | null
  /** The soft subtitle track is turned off. */
  isSubtitleOff?: boolean
  /** Label of the original audio, e.g. `Japonés`. */
  originalLabel?: string
  servers: readonly ServerEntry[]
  activeServerId: number | null
  onSelectLanguage: (key: string) => void
  onSelectSubtitle: (language: string | null) => void
  onSelectServer: (id: number) => void
}

/** Mode tabs, audio, subtitles and the advanced server pick. */
export function LanguageMenuContent(props: LanguageMenuProps) {
  const matrix = buildLanguageMatrix({
    languages: props.languages,
    selectedKey: props.selectedKey,
    isSubtitleOff: props.isSubtitleOff ?? false,
    originalLabel: props.originalLabel ?? 'Japonés',
  })
  const choose = (entry: MatrixEntry) => {
    if (entry.isOff) return props.onSelectSubtitle(null)
    if (entry.key) props.onSelectLanguage(entry.key)
  }
  const row = (entry: MatrixEntry) => (
    <MenuItem
      key={entry.id}
      isChecked={entry.isChecked}
      isDisabled={!entry.isEnabled}
      reason={entry.reason}
      onSelect={() => choose(entry)}
    >
      {entry.label}
    </MenuItem>
  )
  return (
    <>
      <p className={MENU_HEADING_CLASS}>Modo</p>
      <fieldset className="m-0 flex min-w-0 gap-4 border-0 border-b border-neutral-700 px-3 pt-1 pb-1.5">
        <legend className="sr-only">Modo</legend>
        {matrix.modes.map(({ mode, isChecked, isEnabled, reason }) => (
          <button
            key={mode}
            type="button"
            aria-pressed={isChecked}
            disabled={!isEnabled}
            title={reason}
            onClick={() => {
              const key = pickMode(props.languages, props.selectedKey, mode)
              if (key) props.onSelectLanguage(key)
            }}
            className="font-label focus-visible:outline-focus aria-pressed:border-brand-300 cursor-pointer border-b-2 border-transparent text-[11px] tracking-[0.16em] text-neutral-400 uppercase focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40 aria-pressed:text-neutral-50"
          >
            {MODE_LABEL[mode]}
          </button>
        ))}
      </fieldset>
      {matrix.note ? (
        <p className="font-body px-3 pt-1 text-[11px] text-neutral-400">
          {matrix.note}
        </p>
      ) : null}
      <p className={MENU_HEADING_CLASS}>Audio</p>
      {matrix.audios.map(row)}
      <p className={MENU_HEADING_CLASS}>Subtítulos</p>
      {matrix.subtitles.map(row)}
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
