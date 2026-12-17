/**
 * Showcase entries for the user domain's components.
 *
 * @module domains/user/showcase/entries
 * @remarks
 * Fixture-only: both components render session-scoped state, which the
 * showcase has no viewer for, so no entry declares a `load`.
 *
 * @see {@link module:pages/showcase}
 */
import AddToList from '@user/components/add-to-list/add-to-list.astro'
import { addToListFixture } from '@user/fixtures'
import type { ShowcaseEntry } from '@components/showcase'
import { listEntrySchema } from './schemas'

const WATCHING_ENTRY = JSON.stringify(addToListFixture.entry)

/** Every user component, in index order. */
export const userShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'add-to-list',
    title: 'AddToList',
    owner: 'user',
    summary:
      'Status select + optimistic PUT/DELETE; anonymous viewers get a sign-in link.',
    component: AddToList,
    fixture: { ...addToListFixture },
    controls: [
      { name: 'malId', label: 'MAL id', kind: 'number' },
      { name: 'isAuthenticated', label: 'Signed in', kind: 'boolean' },
      {
        name: 'entry',
        label: 'List entry (JSON or null)',
        kind: 'json',
        placeholder: WATCHING_ENTRY,
        schema: listEntrySchema,
      },
    ],
    presets: [
      { label: 'anonymous', values: { isAuthenticated: 'false' } },
      {
        label: 'signed in, not in list',
        values: { isAuthenticated: 'true', entry: 'null' },
      },
      {
        label: 'signed in, in list',
        values: { isAuthenticated: 'true', entry: WATCHING_ENTRY },
      },
    ],
    stageClass: 'max-w-xl',
  },
]
