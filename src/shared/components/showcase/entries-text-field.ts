/**
 * Showcase entry for the labelled input.
 *
 * @module shared/components/showcase/entries-text-field
 */
import { IconMail } from '@tabler/icons-react'
import TextField from '../text-field/text-field.astro'
import type { ShowcaseEntry } from './types'

/** TextField and its states. */
export const textFieldShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'text-field',
    title: 'TextField',
    owner: 'shared',
    summary: 'Labelled input with a leading icon, focus and error states.',
    component: TextField,
    fixture: {
      id: 'showcase-field',
      name: 'showcase-field',
      label: 'Email',
      icon: IconMail,
      placeholder: 'you@example.com',
    },
    controls: [
      { name: 'label', label: 'Label', kind: 'text' },
      { name: 'value', label: 'Value', kind: 'text' },
      { name: 'placeholder', label: 'Placeholder', kind: 'text' },
      { name: 'error', label: 'Error', kind: 'text' },
      { name: 'isRevealable', label: 'Password button', kind: 'boolean' },
      { name: 'disabled', label: 'Disabled', kind: 'boolean' },
    ],
    presets: [
      {
        label: 'error',
        values: { value: 'hana@', error: 'Enter a valid email.' },
      },
      { label: 'disabled', values: { disabled: 'true' } },
    ],
    stageClass: 'mx-auto max-w-98',
  },
]
