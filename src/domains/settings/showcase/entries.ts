/**
 * Showcase entries of the settings domain.
 *
 * @module domains/settings/showcase/entries
 * @remarks
 * The rows arrive empty: the script of the page fills them.
 */
import type { ShowcaseEntry } from '@components/showcase'
import { SETTINGS_CATEGORIES } from '@settings/catalog'
import { settingsPanelShowcaseEntries } from './entries-panels'
import { PanelRow } from '@settings/components/panel-row'
import { SettingRow } from '@settings/components/setting-row'
import { SettingsNav } from '@settings/components/settings-nav'
import { SettingsPreview } from '@settings/components/settings-preview'
import { IconLock } from '@tabler/icons-react'

const [setting] = SETTINGS_CATEGORIES.flatMap(({ pages }) =>
  pages.flatMap(({ blocks }) => blocks.flatMap(({ settings }) => settings))
)

export const settingsShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'setting-row',
    title: 'SettingRow',
    owner: 'settings',
    summary: 'One preference and its control.',
    component: SettingRow,
    fixture: { setting },
    controls: [
      { name: 'setting.label', label: 'Label', kind: 'text' },
      { name: 'setting.hint', label: 'Hint', kind: 'text' },
    ],
  },
  {
    slug: 'settings-panel-row',
    title: 'PanelRow',
    owner: 'settings',
    summary: 'A row with its state and what can be done.',
    component: PanelRow,
    fixture: { icon: IconLock, title: 'Password', text: 'Changed in May' },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'text', label: 'Text', kind: 'text' },
    ],
  },
  {
    slug: 'settings-nav',
    title: 'SettingsNav',
    owner: 'settings',
    summary: 'Categories of the preferences.',
    component: SettingsNav,
    fixture: { current: 'subtitles', isSignedIn: false },
    controls: [
      { name: 'current', label: 'Page', kind: 'text' },
      { name: 'isSignedIn', label: 'Signed in', kind: 'boolean' },
    ],
    stageClass: 'mx-auto max-w-58',
  },
  {
    slug: 'settings-preview',
    title: 'SettingsPreview',
    owner: 'settings',
    summary: 'What the settings of a page do.',
    component: SettingsPreview,
    fixture: { kind: 'subtitles' },
    controls: [
      {
        name: 'kind',
        label: 'Kind',
        kind: 'select',
        options: [
          'episode',
          'subtitles',
          'crossfade',
          'sound',
          'lyrics',
          'reader',
          'mini',
          'cards',
          'home',
          'spoilers',
          'hidden',
        ],
      },
    ],
  },
  ...settingsPanelShowcaseEntries,
]
