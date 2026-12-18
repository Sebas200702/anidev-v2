/**
 * Single source of the account menu links, shared by the server-rendered
 * `account-menu.astro` and the client-built menu of edge-cached pages.
 *
 * @module shared/components/account-menu/entries
 */
import type { AccountMenuEntry } from './types'

export type { AccountMenuEntry, AccountMenuIcon } from './types'

/**
 * @param returnTo Page to come back to after verifying the email.
 * @param canVerifyEmail Adds the verify-email entry.
 */
export const accountMenuEntries = (
  returnTo: string,
  canVerifyEmail: boolean
): readonly AccountMenuEntry[] => [
  { label: 'Edit profile', href: '/preferences/profile', icon: 'userEdit' },
  { label: 'Change theme', href: '/preferences/theme', icon: 'palette' },
  { label: 'Preferences', href: '/preferences', icon: 'adjustments' },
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
