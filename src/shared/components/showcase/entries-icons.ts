/**
 * Showcase entries for the shared icon components.
 *
 * @module shared/components/showcase/entries-icons
 */
import { Icon } from '@components/icon'
import { NAV_ICON_NAMES, NavIcon } from '@components/nav-icon'
import { IconSearch } from '@tabler/icons-react'
import type { ShowcaseEntry } from './types'

/** The sprite-backed icon and the navigation glyphs. */
export const iconShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'icon',
    title: 'Icon',
    owner: 'shared',
    summary:
      'Sprite-backed Tabler icon: a `<use>` reference to one shared sprite instead of inline SVG per icon.',
    component: Icon,
    fixture: { icon: IconSearch, class: 'size-8' },
    controls: [
      { name: 'class', label: 'Classes', kind: 'text' },
      { name: 'strokeWidth', label: 'Stroke width', kind: 'number' },
    ],
    presets: [
      { label: 'large brand', values: { class: 'size-12 text-brand-300' } },
      {
        label: 'small muted',
        values: { class: 'size-4 text-on-surface-muted' },
      },
    ],
    stageClass: 'flex justify-center',
  },
  {
    slug: 'nav-icon',
    title: 'NavIcon',
    owner: 'shared',
    summary:
      'Glyph of a main navigation section, shared by the header and the tab bar.',
    component: NavIcon,
    fixture: { name: 'anime', class: 'size-8' },
    controls: [
      {
        name: 'name',
        label: 'Section',
        kind: 'select',
        options: NAV_ICON_NAMES,
      },
      { name: 'class', label: 'Classes', kind: 'text' },
    ],
    presets: NAV_ICON_NAMES.map((name) => ({ label: name, values: { name } })),
    stageClass: 'flex justify-center',
  },
]
