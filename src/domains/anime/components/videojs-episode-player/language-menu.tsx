/**
 * "Idioma" menu: one selector for subtitles (separate tracks and built-in ones), dubs and, under "Avanzado", the
 * server.
 *
 * @module anime/components/videojs-episode-player/language-menu
 * @remarks
 * Presentational. Labels come from the server (`{ language, label }`); only
 * the group titles are UI copy. The server list shows names only.
 */
import { Menu } from '@videojs/react'
import {
  languageKey,
  optionLabel,
  type PlaybackLanguageOption,
} from '@player/engines/episode/languages'
import { OptionsMenuShell, menuItemClass } from './options-menu'
import type { LanguageMenuModel } from './episode-player-types'

const groupLabel =
  'px-4 pt-2 pb-1 font-label text-[10px] uppercase tracking-[0.2em] text-neutral-400'

interface LanguageGroupProps {
  title: string
  options: readonly PlaybackLanguageOption[]
}

const LanguageGroup = ({ title, options }: LanguageGroupProps) => {
  if (options.length === 0) return null
  return (
    <Menu.Group>
      <Menu.GroupLabel className={groupLabel}>{title}</Menu.GroupLabel>
      {options.map((option) => (
        <Menu.RadioItem
          key={languageKey(option)}
          value={languageKey(option)}
          className={menuItemClass}
        >
          {optionLabel(option)}
        </Menu.RadioItem>
      ))}
    </Menu.Group>
  )
}

export const LanguageMenu = ({
  languages,
  selectedKey,
  onSelect,
  servers,
  activeServerId,
  onServerSelect,
}: LanguageMenuModel) => {
  if (languages.length === 0) return null
  const selected = languages.find(
    (option) => languageKey(option) === selectedKey
  )
  // Burned-in subtitles are still "Subtitulado"; their label tells them apart.
  const subs = languages.filter(({ kind }) => kind !== 'dub')
  const dubs = languages.filter(({ kind }) => kind === 'dub')

  return (
    <OptionsMenuShell
      label="Idioma"
      selectedLabel={selected ? optionLabel(selected) : '—'}
    >
      <Menu.RadioGroup
        value={selectedKey ?? ''}
        onValueChange={onSelect}
        aria-label="Idioma"
      >
        <LanguageGroup title="Subtitulado" options={subs} />
        <LanguageGroup title="Doblado" options={dubs} />
      </Menu.RadioGroup>
      {servers.length > 1 && (
        <>
          <Menu.Separator className="my-2 h-px bg-neutral-800" />
          <Menu.Group>
            <Menu.GroupLabel className={groupLabel}>
              Avanzado · Servidor
            </Menu.GroupLabel>
            <Menu.RadioGroup
              value={String(activeServerId ?? '')}
              onValueChange={(value) => onServerSelect(Number(value))}
              aria-label="Servidor"
            >
              {servers.map(({ id, name }) => (
                <Menu.RadioItem
                  key={id}
                  value={String(id)}
                  className={menuItemClass}
                >
                  {name}
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Group>
        </>
      )}
    </OptionsMenuShell>
  )
}
