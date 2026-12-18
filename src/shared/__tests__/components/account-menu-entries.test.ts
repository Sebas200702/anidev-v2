import {
  accountMenuEntries,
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
    ])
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
