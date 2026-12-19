/**
 * Showcase entries for the preference panels of the settings pages.
 *
 * @module domains/settings/showcase/entries-panels
 * @remarks
 * Fixture-only: the pages pass the account state, and the page script fills in
 * the live values (counts, sessions, shortcuts), so the rows here are the
 * server-rendered shell.
 */
import type { ShowcaseEntry } from '@components/showcase'
import { DataPanel } from '@settings/components/data-panel'
import { PrivacyPanel } from '@settings/components/privacy-panel'
import { SecurityPanel } from '@settings/components/security-panel'
import { ShortcutsPanel } from '@settings/components/shortcuts-panel'
import { SpoilerCover } from '@settings/components/spoiler-cover'

const SECURITY = {
  hasPassword: true,
  canUnlink: true,
  providers: [
    { id: 'google', label: 'Google', isLinked: true },
    { id: 'discord', label: 'Discord', isLinked: false },
    { id: 'twitch', label: 'Twitch', isLinked: false },
    { id: 'github', label: 'GitHub', isLinked: true },
  ],
  sessions: [
    {
      id: 's1',
      name: 'Firefox on Linux',
      isPhone: false,
      isCurrent: true,
      usedAt: '2026-12-18T10:00:00.000Z',
    },
    {
      id: 's2',
      name: 'Safari on iPhone',
      isPhone: true,
      isCurrent: false,
      usedAt: '2026-12-10T21:30:00.000Z',
    },
  ],
}

/** Data, privacy, security and shortcuts panels, and the spoiler cover. */
export const settingsPanelShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'data-panel',
    title: 'DataPanel',
    owner: 'settings',
    summary: 'Export, import and reset of the preferences and lists.',
    component: DataPanel,
    fixture: { isSignedIn: true },
    controls: [{ name: 'isSignedIn', label: 'Signed in', kind: 'boolean' }],
    presets: [{ label: 'guest', values: { isSignedIn: 'false' } }],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'privacy-panel',
    title: 'PrivacyPanel',
    owner: 'settings',
    summary: 'What is kept, where, and how to clear it.',
    component: PrivacyPanel,
    fixture: { isSignedIn: true, searches: 12 },
    controls: [
      { name: 'isSignedIn', label: 'Signed in', kind: 'boolean' },
      { name: 'searches', label: 'Saved searches', kind: 'number' },
    ],
    presets: [
      { label: 'guest', values: { isSignedIn: 'false' } },
      { label: 'one search', values: { searches: '1' } },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'security-panel',
    title: 'SecurityPanel',
    owner: 'settings',
    summary: 'Email, password, linked accounts and open sessions.',
    component: SecurityPanel,
    fixture: {
      security: SECURITY,
      email: 'hana@example.com',
      isVerified: true,
      canVerify: false,
    },
    controls: [
      { name: 'email', label: 'Email', kind: 'text' },
      { name: 'isVerified', label: 'Email verified', kind: 'boolean' },
      { name: 'canVerify', label: 'Can verify email', kind: 'boolean' },
      { name: 'security.hasPassword', label: 'Has password', kind: 'boolean' },
      { name: 'security.canUnlink', label: 'Can unlink', kind: 'boolean' },
    ],
    presets: [
      {
        label: 'unverified',
        values: { isVerified: 'false', canVerify: 'true' },
      },
      { label: 'social only', values: { 'security.hasPassword': 'false' } },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'shortcuts-panel',
    title: 'ShortcutsPanel',
    owner: 'settings',
    summary: 'Keyboard shortcuts of the app with their current keys.',
    component: ShortcutsPanel,
    fixture: {},
    controls: [],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'spoiler-cover',
    title: 'SpoilerCover',
    owner: 'settings',
    summary:
      'Uncovers the parts marked as spoilers; the optional button uncovers all of them.',
    component: SpoilerCover,
    fixture: { button: true },
    controls: [
      { name: 'button', label: 'Show spoilers button', kind: 'boolean' },
    ],
  },
]
