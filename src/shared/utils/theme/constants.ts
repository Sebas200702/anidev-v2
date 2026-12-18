/**
 * @module shared/utils/theme/constants
 */
import type { Appearance, Theme } from './types'

export const THEME_MODES = ['dark', 'light', 'system', 'hour'] as const

export const DEFAULT_THEME: Theme = {
  id: 'anidev',
  name: 'AniDev',
  hue: 0,
  intensity: 0,
  accent: '#4a89ff',
}

export const THEME_PRESETS: readonly Theme[] = [
  DEFAULT_THEME,
  { id: 'sakura', name: 'Sakura', hue: 350, intensity: 70, accent: '#ff7eb6' },
  {
    id: 'midnight',
    name: 'Midnight',
    hue: 278,
    intensity: 100,
    accent: '#8f7bff',
  },
  { id: 'matcha', name: 'Matcha', hue: 140, intensity: 65, accent: '#8cc84b' },
  { id: 'ember', name: 'Ember', hue: 45, intensity: 70, accent: '#ff8a3d' },
  { id: 'ink', name: 'Ink', hue: 0, intensity: 0, accent: '#f0f0f0' },
]

export const THEME_ACCENTS = [
  { name: 'Blue', color: '#4a89ff' },
  { name: 'Violet', color: '#8f7bff' },
  { name: 'Pink', color: '#ff7eb6' },
  { name: 'Red', color: '#ff5c5c' },
  { name: 'Orange', color: '#ff8a3d' },
  { name: 'Yellow', color: '#f4c430' },
  { name: 'Green', color: '#5fbf6b' },
] as const

export const DEFAULT_APPEARANCE: Appearance = {
  mode: 'dark',
  themeId: DEFAULT_THEME.id,
  customThemes: [],
}

/** Themes a user can keep. */
export const MAX_CUSTOM_THEMES = 12
export const MAX_THEME_NAME = 20
