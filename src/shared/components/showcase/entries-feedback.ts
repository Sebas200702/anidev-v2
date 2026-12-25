/**
 * Showcase entries for the shared toaster and confirmation.
 *
 * @module shared/components/showcase/entries-feedback
 */
import ToastPreview from '@components/toaster/toast-preview.astro'
import { confirmShowcaseEntry } from './entries-confirm'
import type { ShowcaseEntry } from './types'

const toastValues = (
  kind: string,
  title: string,
  detail = '',
  actionLabel = ''
) => ({ kind, title, detail, actionLabel })

/** Every kind of toast and both tones of the confirmation. */
export const feedbackShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'toaster',
    title: 'Toaster',
    owner: 'shared',
    summary:
      'The one notification: ticket with artwork or icon, title, detail and an optional Undo or Retry stub. 4 s, 8 s with an action, errors stay; at most 3.',
    component: ToastPreview,
    fixture: {
      kind: 'removed',
      title: 'Harbor Lights removed from the list',
      detail: 'Your place at episode 8 is kept',
      actionLabel: 'Undo',
    },
    controls: [
      {
        name: 'kind',
        label: 'Kind',
        kind: 'select',
        options: ['success', 'removed', 'added', 'info', 'error', 'working'],
      },
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'detail', label: 'Detail', kind: 'text' },
      { name: 'actionLabel', label: 'Action', kind: 'text' },
      {
        name: 'icon',
        label: 'Icon',
        kind: 'select',
        options: ['', 'link', 'download'],
      },
    ],
    presets: [
      {
        label: 'success',
        values: toastValues('success', 'Moved to Completed', 'Tide Runners'),
      },
      {
        label: 'removed',
        values: toastValues('removed', 'Removed from the queue', '', 'Undo'),
      },
      {
        label: 'added',
        values: toastValues(
          'added',
          '12 songs added to the queue',
          'Crimson Spire',
          'Undo'
        ),
      },
      {
        label: 'info',
        values: toastValues('info', 'Invite link copied', 'Send it on'),
      },
      {
        label: 'error',
        values: toastValues(
          'error',
          'Could not save the playlist',
          'Check your connection',
          'Retry'
        ),
      },
      {
        label: 'working',
        values: toastValues('working', 'Saving 40 songs to a playlist'),
      },
    ],
  },
  confirmShowcaseEntry,
]
