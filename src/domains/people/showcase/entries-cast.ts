/**
 * Showcase entries for the people role, work and cast components.
 *
 * @module domains/people/showcase/entries-cast
 * @remarks Fixture-only: the page route hands every component plain data.
 */
import type { ShowcaseEntry } from '@components/showcase'
import { RoleCard } from '@people/components/role-card'
import { VoiceActors } from '@people/components/voice-actors'
import { WorkCard } from '@people/components/work-card'
import {
  APPEARANCE_FIXTURE,
  VOICE_ACTORS_FIXTURE,
  VOICE_FIXTURE,
} from './fixtures-credits'

/** Role card, work card and the voice actor picker. */
export const peopleCastShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'role-card',
    title: 'RoleCard',
    owner: 'people',
    summary:
      'A character the person voices, with the first anime it appears in.',
    component: RoleCard,
    fixture: { voice: VOICE_FIXTURE },
    controls: [
      { name: 'voice.character.name', label: 'Character', kind: 'text' },
      { name: 'voice.language', label: 'Language', kind: 'text' },
      { name: 'showLanguage', label: 'Show language', kind: 'boolean' },
    ],
    presets: [{ label: 'with language', values: { showLanguage: 'true' } }],
    stageClass: 'max-w-56',
  },
  {
    slug: 'work-card',
    title: 'WorkCard',
    owner: 'people',
    summary: 'A work where a character appears, with the character role.',
    component: WorkCard,
    fixture: { work: APPEARANCE_FIXTURE },
    controls: [
      { name: 'work.title', label: 'Title', kind: 'text' },
      {
        name: 'work.medium',
        label: 'Medium',
        kind: 'select',
        options: ['anime', 'manga'],
      },
      {
        name: 'work.role',
        label: 'Role',
        kind: 'select',
        options: ['Main', 'Supporting', 'Background'],
      },
    ],
    presets: [{ label: 'manga', values: { 'work.medium': 'manga' } }],
    stageClass: 'max-w-56',
  },
  {
    slug: 'voice-actors',
    title: 'VoiceActors',
    owner: 'people',
    summary:
      'Cast of a character grouped by language; the full view adds the language picker.',
    component: VoiceActors,
    fixture: { groups: VOICE_ACTORS_FIXTURE },
    controls: [
      { name: 'limit', label: 'Limit (empty = full view)', kind: 'number' },
      { name: 'viewAllHref', label: 'View all link', kind: 'text' },
    ],
    presets: [
      { label: 'full view', values: {} },
      { label: 'summary', values: { limit: '2', viewAllHref: '#' } },
    ],
    stageClass: 'max-w-3xl',
  },
]
