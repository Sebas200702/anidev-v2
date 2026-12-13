/**
 * Sections and shortcut rows of the preferences panel.
 *
 * @module domains/player/utils/prefs-sections/constants
 */

/** Identifier of a preferences section. */
export type PrefsSectionId =
  | 'playback'
  | 'subtitles'
  | 'image'
  | 'shortcuts'
  | 'reader'

/** Navigation entry of the panel (shell FIG. 14-20). */
export interface PrefsSection {
  id: PrefsSectionId
  label: string
  /** Only meaningful with a physical keyboard (hidden on touch-only). */
  keyboardOnly?: boolean
}

/** The five sections, in navigation order. */
export const PREFS_SECTIONS: readonly PrefsSection[] = [
  { id: 'playback', label: 'Reproducción' },
  { id: 'subtitles', label: 'Subtítulos' },
  { id: 'image', label: 'Imagen' },
  { id: 'shortcuts', label: 'Atajos', keyboardOnly: true },
  { id: 'reader', label: 'Lector' },
]

/** One row of the shortcut list. */
export interface ShortcutRow {
  label: string
  keys: readonly string[]
}

/** Shortcuts of the episode player, mirroring `engines/episode/shortcuts`. */
export const SHORTCUT_GROUPS: readonly {
  title: string
  rows: readonly ShortcutRow[]
}[] = [
  {
    title: 'Reproducción',
    rows: [
      { label: 'Reproducir / pausar', keys: ['Espacio', 'K'] },
      { label: 'Retroceder / adelantar 10 s', keys: ['J', 'L'] },
      { label: 'Retroceder / adelantar 5 s', keys: ['←', '→'] },
      { label: 'Volumen', keys: ['↑', '↓'] },
      { label: 'Silenciar', keys: ['M'] },
      { label: 'Velocidad − / +', keys: ['<', '>'] },
      { label: 'Saltar a %', keys: ['0 – 9'] },
    ],
  },
  {
    title: 'Cola y pistas',
    rows: [
      { label: 'Siguiente / anterior', keys: ['N', 'Shift+N'] },
      { label: 'Omitir segmento', keys: ['S'] },
      { label: 'Subtítulos', keys: ['C'] },
    ],
  },
  {
    title: 'Ventana',
    rows: [
      { label: 'Pantalla completa', keys: ['F'] },
      { label: 'Imagen en imagen', keys: ['P'] },
      { label: 'Mover mini-reproductor', keys: ['Alt+flechas'] },
      { label: 'Reordenar en cola', keys: ['Alt+↑↓'] },
    ],
  },
]
