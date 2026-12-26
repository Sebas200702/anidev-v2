/**
 * Showcase entry of the Grid/List switch.
 *
 * @module shared/components/showcase/entries-view-switch
 */
import { ViewSwitch } from '@components/view-switch'
import type { ShowcaseEntry } from './types'

/** The Grid/List radios of a catalog. */
export const viewSwitchShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'view-switch',
    title: 'ViewSwitch',
    owner: 'shared',
    summary: 'Grid/List switch; its container reads the choice with :has().',
    component: ViewSwitch,
    fixture: { name: 'showcase-view', checked: 'grid' },
    controls: [
      {
        name: 'checked',
        label: 'Checked',
        kind: 'select',
        options: ['grid', 'list'],
      },
    ],
    presets: [{ label: 'list', values: { checked: 'list' } }],
    stageClass: 'max-w-xs',
  },
]
