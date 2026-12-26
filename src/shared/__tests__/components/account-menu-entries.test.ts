import {
  accountMenuEntries,
  guestAuthEntries,
  guestMenuEntries,
  type AccountMenuEntry,
} from '@components/account-menu/entries'
import { describe, expect, it } from 'vitest'

const summary = (entries: readonly AccountMenuEntry[]) =>
  entries.map(({ label, href, icon }) => ({ label, href, icon }))

describe('accountMenuEntries', () => {
  it('lists the preferences pages without email verification', () => {
    expect(summary(accountMenuEntries('/anime/1', false))).toEqual([
      { label: 'Edit profile', href: '/preferences/profile', icon: 'userEdit' },
      { label: 'Change theme', href: '/preferences/theme', icon: 'palette' },
      { label: 'Preferences', href: '/preferences', icon: 'adjustments' },
      { label: 'AniParty', href: '/party', icon: 'ticket' },
    ])
  })

  it('offers AniParty only where the header has no catalog nav', () => {
    const party = guestMenuEntries().find((entry) => entry.href === '/party')
    expect(party?.phoneOnly).toBe(true)
  })

  it('adds verify email with the return query when allowed', () => {
    const entries = accountMenuEntries('/anime/1?tab=x', true)
    expect(entries.at(-1)).toEqual({
      label: 'Verify email',
      href: '/onboarding/verify-email?callbackURL=%2Fanime%2F1%3Ftab%3Dx',
      icon: 'mailCheck',
    })
  })
})

describe('guest entries', () => {
  it('share the preference pages and add sign in and register', () => {
    expect(summary(guestMenuEntries()).map((e) => e.href)).toEqual([
      '/preferences/profile',
      '/preferences/theme',
      '/preferences',
      '/party',
    ])
    expect(summary(guestAuthEntries('/a b'))).toEqual([
      { label: 'Sign in', href: '/login?callbackURL=%2Fa%20b', icon: 'login2' },
      {
        label: 'Create account',
        href: '/register?callbackURL=%2Fa%20b',
        icon: 'userPlus',
      },
    ])
  })
})
