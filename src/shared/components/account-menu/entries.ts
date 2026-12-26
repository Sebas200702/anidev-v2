/**
 * Single source of the account menu links, shared by the server-rendered
 * `account-menu.astro` and the client-built menu of edge-cached pages.
 *
 * @module shared/components/account-menu/entries
 */
import type { AccountMenuEntry } from './types'

export type { AccountMenuEntry, AccountMenuIcon } from './types'

/** Label of the local profile of someone who is not signed in. */
export const GUEST_NAME = 'Guest'
/** Line under the name of a local profile. */
export const GUEST_NOTE = 'Saved on this device'

/** Pages every menu offers, with or without an account. */
const PREFERENCE_ENTRIES: readonly AccountMenuEntry[] = [
  { label: 'Edit profile', href: '/preferences/profile', icon: 'userEdit' },
  { label: 'Change theme', href: '/preferences/theme', icon: 'palette' },
  { label: 'Preferences', href: '/preferences', icon: 'adjustments' },
  { label: 'AniParty', href: '/party', icon: 'ticket', phoneOnly: true },
]

/**
 * @param returnTo Page to come back to after verifying the email.
 * @param canVerifyEmail Adds the verify-email entry.
 */
export const accountMenuEntries = (
  returnTo: string,
  canVerifyEmail: boolean
): readonly AccountMenuEntry[] => [
  ...PREFERENCE_ENTRIES,
  ...(canVerifyEmail
    ? [
        {
          label: 'Verify email',
          href: `/onboarding/verify-email?callbackURL=${encodeURIComponent(returnTo)}`,
          icon: 'mailCheck' as const,
        },
      ]
    : []),
]

/** Entries of the local profile menu of a visitor. */
export const guestMenuEntries = (): readonly AccountMenuEntry[] =>
  PREFERENCE_ENTRIES

const authHref = (path: '/login' | '/register', returnTo: string): string =>
  returnTo === '/'
    ? path
    : `${path}?callbackURL=${encodeURIComponent(returnTo)}`

/** Sign in / Create account entries at the bottom of the local profile menu. */
export const guestAuthEntries = (
  returnTo: string
): readonly AccountMenuEntry[] => [
  { label: 'Sign in', href: authHref('/login', returnTo), icon: 'login2' },
  {
    label: 'Create account',
    href: authHref('/register', returnTo),
    icon: 'userPlus',
  },
]
