/**
 * Showcase entries for the form pieces.
 *
 * @module shared/components/showcase/entries-text-field
 */
import { IconArrowRight, IconMail } from '@tabler/icons-react'
import FormAlert from '../form-alert/form-alert.astro'
import SubmitButton from '../submit-button/submit-button.astro'
import TextField from '../text-field/text-field.astro'
import type { ShowcaseEntry } from './types'

/** TextField and its states, the form alert and the submit button. */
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
  {
    slug: 'form-alert',
    title: 'FormAlert',
    owner: 'shared',
    summary: 'General error of a form, announced when it changes.',
    component: FormAlert,
    fixture: { message: 'Invalid email or password. Try again.' },
    controls: [{ name: 'message', label: 'Message', kind: 'text' }],
    stageClass: 'mx-auto max-w-98',
  },
  {
    slug: 'submit-button',
    title: 'SubmitButton',
    owner: 'shared',
    summary: 'Full-width primary button; busy while its form is.',
    component: SubmitButton,
    fixture: {
      label: 'Continue',
      busyLabel: 'Saving',
      icon: IconArrowRight,
      isIconLast: true,
    },
    controls: [
      { name: 'label', label: 'Label', kind: 'text' },
      { name: 'isIconLast', label: 'Icon last', kind: 'boolean' },
    ],
    stageClass: 'mx-auto max-w-98',
  },
]
