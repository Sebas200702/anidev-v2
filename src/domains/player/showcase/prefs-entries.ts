/**
 * Showcase entries of the preferences panel and its entry button.
 *
 * @module domains/player/showcase/prefs-entries
 */
import PrefsButtonShowcase from '@player/components/PrefsPanel/PrefsButtonShowcase.astro'
import PrefsPanelShowcase from '@player/components/PrefsPanel/PrefsPanelShowcase.astro'
import type { ShowcaseEntry } from '@components/showcase'

const sectionControl = {
  name: 'section',
  label: 'Section',
  kind: 'select',
  options: ['playback', 'subtitles', 'image', 'shortcuts', 'reader'],
} as const

/** Preferences panel (FIG. 14-20) and the settings icon of the bars. */
export const prefsShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'prefs-panel',
    title: 'PrefsPanel',
    owner: 'player',
    summary:
      'Preferencias: five sections (Reproducción, Subtítulos, Imagen, Atajos, Lector) with the section list on the left. Changes apply at once; "Restablecer sección" resets only the open one. The Imagen section shows the device state and opens the image settings.',
    component: PrefsPanelShowcase,
    fixture: { section: 'playback', banner: 'ready' },
    controls: [
      sectionControl,
      {
        name: 'banner',
        label: 'Device (Imagen)',
        kind: 'select',
        options: ['checking', 'ready', 'unsupported', 'remote'],
      },
    ],
    stageClass: 'max-w-4xl',
  },
  {
    slug: 'prefs-panel-mobile',
    title: 'PrefsPanel (mobile)',
    owner: 'player',
    summary:
      'Narrow layout of the preferences: the section list is the first screen and each section a screen with a back button. Shown here on a section screen.',
    component: PrefsPanelShowcase,
    fixture: { section: 'playback', banner: 'ready', isMobile: true },
    controls: [sectionControl],
    stageClass: 'max-w-sm',
  },
  {
    slug: 'prefs-button',
    title: 'PrefsButton',
    owner: 'player',
    summary:
      'Settings icon in the quiet group of the docked bars. It opens the preferences panel.',
    component: PrefsButtonShowcase,
    fixture: {},
    controls: [],
    stageClass: 'max-w-xs',
  },
]
