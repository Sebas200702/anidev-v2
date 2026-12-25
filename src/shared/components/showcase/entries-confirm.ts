/**
 * Showcase entry for the shared confirmation.
 *
 * @module shared/components/showcase/entries-confirm
 */
import ConfirmPreview from '@components/confirm/confirm-preview.astro'
import type { ShowcaseEntry } from './types'

export const confirmShowcaseEntry: ShowcaseEntry = {
  slug: 'confirm',
  title: 'Confirm',
  owner: 'shared',
  summary:
    'The one confirmation: next to its trigger on desktop, a bottom sheet on phones, centered without a trigger. Cancel has the focus.',
  component: ConfirmPreview,
  fixture: {
    title: 'Clear your episode progress?',
    body: 'You will lose your place in 48 episodes. This cannot be undone.',
    confirmLabel: 'Clear',
    tone: 'danger',
  },
  controls: [
    { name: 'title', label: 'Title', kind: 'text' },
    { name: 'body', label: 'Body', kind: 'text' },
    { name: 'confirmLabel', label: 'Confirm', kind: 'text' },
    { name: 'cancelLabel', label: 'Cancel', kind: 'text' },
    {
      name: 'tone',
      label: 'Tone',
      kind: 'select',
      options: ['danger', 'default'],
    },
    {
      name: 'alternativeLabel',
      label: 'Middle actions (| between)',
      kind: 'text',
    },
    {
      name: 'layout',
      label: 'Layout',
      kind: 'select',
      options: ['anchored', 'sheet', 'center'],
    },
  ],
  presets: [
    { label: 'danger', values: { tone: 'danger' } },
    {
      label: 'default',
      values: {
        tone: 'default',
        title: 'Remove Harbor Lights from the list?',
        body: 'Your place is kept.',
        confirmLabel: 'Remove',
        cancelLabel: 'Keep it',
      },
    },
    {
      label: 'two ways',
      values: {
        tone: 'default',
        title: 'Replace your queue with this?',
        body: '12 songs are waiting in it.',
        confirmLabel: 'Replace',
        alternativeLabel: 'Keep queue',
      },
    },
    {
      label: 'several ways',
      values: {
        tone: 'default',
        title: 'Which language do you want?',
        body: 'Yours is not in this episode.',
        confirmLabel: 'Spanish audio',
        alternativeLabel: 'English subtitles|Portuguese subtitles|Japanese',
      },
    },
  ],
}
